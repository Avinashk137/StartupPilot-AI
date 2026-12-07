import React from 'react'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  lightText?: boolean
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', lightText = true }) => {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl'
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg'

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} relative flex items-center justify-center bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30 ring-1 ring-white/20`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 14h3.5l2.5-6 4 10 2.5-5H21" />
          <circle cx="19.5" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-bold tracking-tight ${lightText ? 'text-white' : 'text-slate-900'}`}>
          InsightPulse{' '}
          <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">AI</span>
        </span>
        {size !== 'sm' && (
          <span className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${lightText ? 'text-slate-400' : 'text-slate-500'}`}>
            Smart Analytics
          </span>
        )}
      </div>
    </div>
  )
}
