import Script from 'next/script'

export function ThemeInitScript() {
  const code = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`
  return (
    <Script id="theme-init" strategy="beforeInteractive">
      {code}
    </Script>
  )
}