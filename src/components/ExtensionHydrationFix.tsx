'use client'

export function ExtensionHydrationFix() {
  return (
    <script
      id="extension-hydration-fix"
      dangerouslySetInnerHTML={{
        __html: `
          (function () {
            try {
              var body = document.body;
              if (body) {
                if (body.hasAttribute('cz-shortcut-listen')) {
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
                        document.body.removeAttribute('cz-shortcut-listen');
                      }
                    });
                  });
                  observer.observe(body, {
                    attributes: true,
                    attributeFilter: ['cz-shortcut-listen'],
                  });
                }
              }
            } catch (e) {}
          })();
        `,
      }}
    />
  )
}
