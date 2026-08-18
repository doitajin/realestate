'use client'

// Browser extensions (e.g. ColorZilla) inject attributes like
// cz-shortcut-listen="true" into <body> before React hydrates, which
// triggers a dev-only hydration mismatch warning. This script removes
// the attribute before hydration and guards against re-addition.
// Safe on the server (no extensions there) and in production — it only
// neutralizes extension-injected DOM noise.
export function ExtensionHydrationFix() {
  return (
    <script
      id="extension-hydration-fix"
      dangerouslySetInnerHTML={{
        __html: `
          (function () {
            var body = document.body;
            if (body && body.hasAttribute('cz-shortcut-listen')) {
              body.removeAttribute('cz-shortcut-listen');
            }
            if (!window.__czGuard) {
              window.__czGuard = true;
              var observer = new MutationObserver(function (mutations) {
                mutations.forEach(function (m) {
                  if (
                    m.type === 'attributes' &&
                    m.attributeName === 'cz-shortcut-listen'
                  ) {
                    body.removeAttribute('cz-shortcut-listen');
                  }
                });
              });
              observer.observe(body, {
                attributes: true,
                attributeFilter: ['cz-shortcut-listen'],
              });
            }
          })();
        `,
      }}
    />
  )
}
