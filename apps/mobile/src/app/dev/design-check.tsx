import { Redirect } from 'expo-router';

// The dev-only design check page (gymos://dev/design-check). The page body lives
// in src/dev/DesignCheck.tsx, outside the router tree. Metro folds `__DEV__` to
// a constant, so in a release build this branch (and the require, and with it
// the whole page and its fixtures) is stripped from the bundle, and the route
// only redirects home. Do not turn the require into a top-level import: that
// would pull the page into the release bundle again.
export default __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/dev/DesignCheck').default
  : function DesignCheckDisabled() {
      return <Redirect href="/" />;
    };
