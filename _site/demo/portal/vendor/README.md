# Offline AngularJS

The portal boot chain tries `vendor/angular.min.js` **before** falling back to two CDNs. With the
file present the demo has no third-party dependency and works air-gapped.

To vendor it:

```bash
curl -o demo/portal/vendor/angular.min.js \
  https://ajax.googleapis.com/ajax/libs/angularjs/1.8.3/angular.min.js
```

Or download angular.min.js from https://code.angularjs.org/1.8.3/ and save it here under that exact
name.
Version 1.8.3 is what the demo was built against. The Scope Bridge and Sanctions Autofill depend
on real AngularJS 1.x internals — angular.element(el).scope(), scope.$eval, scope.$apply,
ngModel.$setViewValue, triggerHandler — so don't substitute a different major version or a
reimplementation. ngRoute isn't needed; the portal utilizes its own hash router.
If neither the local file nor a CDN is reachable, the portal displays an explicit notice panel with
these instructions instead of a blank page.