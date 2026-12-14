/* GlitchTip / Sentry browser error monitoring. */
(function () {
    'use strict';

    if (!window.Sentry || typeof window.Sentry.init !== 'function') {
        return;
    }

    window.Sentry.init({
        dsn: 'https://2e5f298c2e4549a3befd25fa21b1046b@app.glitchtip.com/30519',
        environment: 'masha',
        tracesSampleRate: 0.01,
        autoSessionTracking: false,
    });
})();
