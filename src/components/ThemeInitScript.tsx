const code = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`

export function ThemeInitScript() {
  return (
    <template id="theme-init" dangerouslySetInnerHTML={{ __html: code }} />
  )
}