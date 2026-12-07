from fastapi import APIRouter, Depends, HTTPException
from ..core.dependencies import get_current_user
from ..core.supabase_client import supabase_admin, resolve_db_client

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/stats")
async def get_dashboard_stats(
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        uid = str(current_user.id)
        # Fetch counts via count="exact"
        total_res = db.table("projects").select("*", count="exact").eq("user_id", uid).execute()
        total_projects = total_res.count or 0

        completed_res = db.table("projects").select("*", count="exact").eq("user_id", uid).eq("status", "completed").execute()
        completed = completed_res.count or 0

        partial_res = db.table("projects").select("*", count="exact").eq("user_id", uid).eq("status", "partial").execute()
        partial = partial_res.count or 0

        processing_res = db.table("projects").select("*", count="exact").eq("user_id", uid).eq("status", "processing").execute()
        processing = processing_res.count or 0

        failed_res = db.table("projects").select("*", count="exact").eq("user_id", uid).eq("status", "failed").execute()
        failed = failed_res.count or 0

        unread_res = db.table("notifications").select("*", count="exact").eq("user_id", uid).eq("is_read", False).execute()
        unread = unread_res.count or 0

        latest_scores = None
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch dashboard stats: {e}")

    return {
        "success": True,
        "data": {
            "total_projects": total_projects,
            "completed_projects": completed,
            "partial_projects": partial,
            "processing_projects": processing,
            "failed_projects": failed,
            "unread_notifications": unread,
            "latest_scores": latest_scores,
        }
    }

@router.get("/activity")
async def get_activity(
    limit: int = 20,
    current_user = Depends(get_current_user),
):
    limit = max(1, min(limit, 100))
    try:
        db = resolve_db_client(supabase_admin)
        # Note: using foreign key embedding syntax. Assuming activity_timeline has foreign key to projects
        result = db.table("activity_timeline").select("*, projects(business_name)").eq("user_id", str(current_user.id)).order("created_at", desc=True).limit(limit).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch activity: {e}")
    
    activities = []
    for activity in result.data:
        project_data = activity.get("projects", {})
        biz_name = project_data.get("business_name") if project_data else ""
        
        activities.append({
            "id": activity.get("id"),
            "action": activity.get("action"),
            "details": activity.get("details"),
            "icon": activity.get("icon"),
            "project_id": activity.get("project_id"),
            "project_name": biz_name,
            "created_at": activity.get("created_at"),
        })

    return {"success": True, "data": activities}

@router.get("/notifications")
async def get_notifications(
    limit: int = 20,
    unread_only: bool = False,
    current_user = Depends(get_current_user),
):
    limit = max(1, min(limit, 100))
    try:
        db = resolve_db_client(supabase_admin)
        query = db.table("notifications").select("*").eq("user_id", str(current_user.id))
        if unread_only:
            query = query.eq("is_read", False)
        
        result = query.order("created_at", desc=True).limit(limit).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch notifications: {e}")

    data = []
    for n in result.data:
        data.append({
            "id": n.get("id"),
            "title": n.get("title"),
            "message": n.get("message"),
            "type": n.get("notification_type"),
            "is_read": n.get("is_read"),
            "project_id": n.get("project_id"),
            "created_at": n.get("created_at"),
        })

    return {"success": True, "data": data}

@router.put("/notifications/read-all")
async def mark_all_read(
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        res = db.table("notifications").update({"is_read": True}).eq("user_id", str(current_user.id)).eq("is_read", False).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to mark notifications as read: {e}")
    count = len(res.data) if res.data else 0
    return {"success": True, "message": f"Marked {count} notifications as read"}

@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        db.table("notifications").update({"is_read": True}).eq("id", notification_id).eq("user_id", str(current_user.id)).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to mark notification as read: {e}")
    return {"success": True, "message": "Marked as read"}

@router.delete("/notifications/clear-all")
async def clear_all_notifications(
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        res = db.table("notifications").delete().eq("user_id", str(current_user.id)).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to clear notifications: {e}")
    count = len(res.data) if res.data else 0
    return {"success": True, "message": f"Cleared {count} notifications"}

@router.delete("/notifications/{notification_id}")
async def delete_notification(
    notification_id: str,
    current_user = Depends(get_current_user),
):
    try:
        db = resolve_db_client(supabase_admin)
        db.table("notifications").delete().eq("id", notification_id).eq("user_id", str(current_user.id)).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete notification: {e}")
    return {"success": True, "message": "Notification deleted"}
