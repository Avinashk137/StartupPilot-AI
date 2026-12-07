import io
import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import StreamingResponse
from datetime import datetime, timezone
import structlog

from ..core.dependencies import get_current_user
from ..core.supabase_client import supabase_admin, resolve_db_client
from .reports import _dict_to_markdown

logger = structlog.get_logger()
router = APIRouter(tags=["Exports"])

@router.get("/stats")
async def get_export_stats(
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        user_id = current_user.id
        
        # We can't do complex aggregates easily via PostgREST without an RPC, 
        # so we'll fetch basic metrics by querying the table (only non-deleted).
        res = db.table("exports").select("status, download_count").eq("user_id", str(user_id)).eq("is_deleted", False).execute()
        
        records = res.data or []
        total = len(records)
        completed = sum(1 for r in records if r.get("status") == "completed")
        pending = sum(1 for r in records if r.get("status") in ["processing", "pending"])
        failed = sum(1 for r in records if r.get("status") == "failed")
        downloads = sum(r.get("download_count") or 0 for r in records)
        
        last_res = db.table("exports").select("created_at").eq("user_id", str(user_id)).eq("is_deleted", False).order("created_at", desc=True).limit(1).execute()
        last_date = last_res.data[0].get("created_at") if last_res.data else None
        
        return {
            "total_reports": total,
            "completed": completed,
            "pending": pending,
            "failed": failed,
            "total_downloads": downloads,
            "last_export_date": last_date
        }
    except Exception as e:
        logger.error(f"Failed to fetch export stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("")
@router.get("/")
async def list_exports(
    search: Optional[str] = None,
    status: Optional[str] = None,
    report_type: Optional[str] = None,
    sort: Optional[str] = "newest",
    page: int = 1,
    limit: int = 20,
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        user_id = current_user.id
        
        query = db.table("exports").select("id, project_id, project_name, industry, country, report_type, status, generated_by, version, download_count, created_at, updated_at", count="exact")
        query = query.eq("user_id", str(user_id)).eq("is_deleted", False)
        
        if status and status.lower() != "all":
            query = query.eq("status", status.lower())
        
        if report_type and report_type.lower() != "all":
            query = query.eq("report_type", report_type)
            
        if search:
            # Simple ilike on project_name
            query = query.ilike("project_name", f"%{search}%")
            
        if sort == "newest":
            query = query.order("created_at", desc=True)
        elif sort == "oldest":
            query = query.order("created_at", desc=False)
        elif sort == "downloads":
            query = query.order("download_count", desc=True)
        elif sort == "project":
            query = query.order("project_name", desc=False)
        elif sort == "industry":
            query = query.order("industry", desc=False)
        else:
            query = query.order("created_at", desc=True)
            
        start = (page - 1) * limit
        end = start + limit - 1
        query = query.range(start, end)
        
        res = query.execute()
        
        return {
            "data": res.data,
            "total": res.count if res.count else len(res.data),
            "page": page,
            "limit": limit
        }
    except Exception as e:
        logger.error(f"Failed to list exports: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{export_id}/preview")
async def preview_export(
    export_id: str,
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        res = db.table("exports").select("content, markdown, html").eq("id", export_id).eq("user_id", str(current_user.id)).eq("is_deleted", False).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Export not found")
        row = res.data[0]
        if not row.get("markdown") and isinstance(row.get("content"), dict):
            row["markdown"] = _dict_to_markdown(row["content"])
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{export_id}")
async def delete_export(
    export_id: str,
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        res = db.table("exports").update({"is_deleted": True}).eq("id", export_id).eq("user_id", str(current_user.id)).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Export not found")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{export_id}/download/{format}")
async def download_export(
    export_id: str,
    format: str,
    current_user = Depends(get_current_user),
):
    format = format.lower()
    if format not in ["docx", "csv", "pptx", "pdf"]:
        raise HTTPException(status_code=400, detail=f"Format {format} not supported")
        
    try:
        db = resolve_db_client(supabase_admin)
        res = db.table("exports").select("*").eq("id", export_id).eq("user_id", str(current_user.id)).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Export not found")
            
        export = res.data[0]
        content = export.get("content") or {}
        if not isinstance(content, dict):
            content = {"report": content}
        project_name = export.get("project_name") or "Project"
        report_type = export.get("report_type") or "report"
        
        filename = f"{project_name.replace(' ', '_')}_{report_type}.{format}"
        file_stream = io.BytesIO()
        
        if format == "docx":
            from docx import Document
            from docx.enum.text import WD_ALIGN_PARAGRAPH
            
            doc = Document()
            
            title = doc.add_heading(f"{project_name} - {report_type.replace('_', ' ').title()}", 0)
            title.alignment = WD_ALIGN_PARAGRAPH.CENTER
            doc.add_paragraph(f"Generated on: {datetime.now().strftime('%Y-%m-%d')}")
            
            def process_dict(d, level=1):
                safe_level = min(level, 9)
                for k, v in d.items():
                    if isinstance(v, dict):
                        doc.add_heading(str(k).replace('_', ' ').title(), level=safe_level)
                        process_dict(v, level + 1)
                    elif isinstance(v, list):
                        doc.add_heading(str(k).replace('_', ' ').title(), level=safe_level)
                        for item in v:
                            if isinstance(item, dict):
                                process_dict(item, level + 2)
                            else:
                                doc.add_paragraph(str(item), style='List Bullet')
                    else:
                        doc.add_heading(str(k).replace('_', ' ').title(), level=safe_level)
                        doc.add_paragraph(str(v))
                        
            process_dict(content)
            doc.save(file_stream)
            media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            
        elif format == "pptx":
            from pptx import Presentation
            
            prs = Presentation()
            
            title_slide_layout = prs.slide_layouts[0]
            slide = prs.slides.add_slide(title_slide_layout)
            title = slide.shapes.title
            subtitle = slide.placeholders[1]
            title.text = f"{project_name} - {report_type.replace('_', ' ').title()}"
            subtitle.text = f"StartupPilot AI Export\nGenerated: {datetime.now().strftime('%Y-%m-%d')}"
            
            bullet_slide_layout = prs.slide_layouts[1]

            def format_slide_lines(val) -> list[str]:
                lines: list[str] = []
                if isinstance(val, str):
                    lines.extend(s.strip() + "." for s in val.split(".") if len(s.strip()) > 3)
                elif isinstance(val, dict):
                    for sub_k, sub_v in val.items():
                        label = str(sub_k).replace("_", " ").title()
                        if isinstance(sub_v, list):
                            lines.append(f"{label}: {', '.join(str(x) for x in sub_v[:4])}")
                        elif isinstance(sub_v, dict):
                            summary = ", ".join(f"{k}: {v}" for k, v in list(sub_v.items())[:4])
                            lines.append(f"{label}: {summary}")
                        else:
                            lines.append(f"{label}: {sub_v}")
                elif isinstance(val, list):
                    for item in val[:6]:
                        if isinstance(item, dict):
                            summary = " | ".join(f"{k.replace('_', ' ').title()}: {v}" for k, v in list(item.items())[:4])
                            lines.append(summary[:200])
                        else:
                            lines.append(str(item)[:200])
                elif val is not None:
                    lines.append(str(val))
                return [ln for ln in lines if ln.strip()][:7]

            for key, value in content.items():
                slide_lines = format_slide_lines(value)
                if not slide_lines:
                    continue
                slide = prs.slides.add_slide(bullet_slide_layout)
                slide.shapes.title.text = str(key).replace('_', ' ').title()
                tf = slide.placeholders[1].text_frame
                for i, line_text in enumerate(slide_lines):
                    if i == 0:
                        tf.text = line_text
                    else:
                        p = tf.add_paragraph()
                        p.text = line_text
            
            prs.save(file_stream)
            media_type = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            
        elif format == "csv":
            import csv
            file_stream = io.StringIO()
            writer = csv.writer(file_stream)
            writer.writerow(["Field", "Value"])
            
            def flatten_dict(d, parent_key='', sep='_'):
                items = []
                for k, v in d.items():
                    new_key = f"{parent_key}{sep}{k}" if parent_key else k
                    if isinstance(v, dict):
                        items.extend(flatten_dict(v, new_key, sep=sep).items())
                    elif isinstance(v, list):
                        items.append((new_key, ", ".join(str(i) for i in v)))
                    else:
                        items.append((new_key, str(v)))
                return dict(items)
                
            flat = flatten_dict(content)
            for k, v in flat.items():
                writer.writerow([k, v])
            
            file_stream.seek(0)
            csv_data = file_stream.getvalue()
            
            db.table("exports").update({
                "download_count": (export.get("download_count") or 0) + 1,
                "last_downloaded": datetime.now(timezone.utc).isoformat()
            }).eq("id", export_id).execute()
            
            return Response(content=csv_data, media_type="text/csv", headers={"Content-Disposition": f"attachment; filename={filename}"})
            
        elif format == "pdf":
            # Just return HTML or markdown, frontend will render PDF because pure python pdf requires heavy libs
            return Response(content=json.dumps({"success": True}), media_type="application/json")

        file_stream.seek(0)
        
        db.table("exports").update({
            "download_count": (export.get("download_count") or 0) + 1,
            "last_downloaded": datetime.now(timezone.utc).isoformat()
        }).eq("id", export_id).execute()
        
        return StreamingResponse(
            iter([file_stream.getvalue()]),
            media_type=media_type,
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Download failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
