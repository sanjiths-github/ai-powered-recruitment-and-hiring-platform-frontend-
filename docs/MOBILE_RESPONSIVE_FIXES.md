# Capacitor responsive UI fixes

Validated on the connected Android phone on December 2, 2026.

## Changes

- Confined Company tables and visually hidden table labels to their scroll containers. Previously the layout viewport expanded from 360px to 502px.
- Replaced the unstyled Interviews header input with the existing search dialog pattern. Previously it pushed header actions outside the screen and expanded the viewport to 509px.
- Added compact, accessible phone header actions with 44px touch targets; their full action labels remain available to assistive technology.
- Improved native card sizing, wrapping controls, sidebar width, dialog spacing, attachment controls and bottom navigation.
- Android Back recognizes navigation and search dialogs, with an Escape fallback for other Radix dialogs.
- Disabled the Next development indicator through its supported configuration. Compile/runtime errors are still surfaced by Next.
- Native layout overrides remain under `.mobile-native`; the interview search dialog also improves the existing web header.

## Actual validation

Ten routes were measured in the real Capacitor WebView: Dashboard, Company, Team, Jobs, Applicants, AI Matches, Interviews, Messages, My Profile and More.

- Physical phone viewport: 360px, ten routes passed.
- CDP emulated widths inside the same WebView: 320px, 390px and 768px, thirty checks passed.
- All forty checks kept document and visual viewport widths equal, with no page-wide horizontal overflow. Wide table contents remain scrollable within their containers.
- At 320px, interview search opened, accepted and cleared input, and closed; navigation opened and closed; the scheduling dialog fit within the viewport and closed. No interview or invitation was submitted.
- TypeScript and ESLint passed; all 47 existing frontend tests passed.

The device was returned to the recruiter dashboard. No account, company, application or interview records were modified during these layout checks.

## Repeat the checks

The debug app must be running and signed in. Use its process ID to forward only its debug WebView socket:

```powershell
$device = 'IJS8NNCQPVW4USXO'
$mobileAppPid = adb -s $device shell pidof io.remotesaas.recruitment
adb -s $device forward tcp:9223 "localabstract:webview_devtools_remote_$mobileAppPid"
$env:MOBILE_TEST_WIDTHS = '320,390,768'
node scripts/mobile-layout-audit.mjs
node scripts/mobile-dialog-audit.mjs
adb -s $device forward --remove tcp:9223
```

Measurements are written to `.mobile-tools/layout/results.json`. Screenshots from a physical-width run without `MOBILE_TEST_WIDTHS` stay in the ignored `.mobile-tools/layout` directory. The scripts neither read credentials nor submit business records. These checks cover the listed recruiter pages; they are not a claim that every candidate route or hardware feature was tested.

The app loads this project's running Next.js UI. These CSS and component changes are available after a page reload; reinstalling the APK is unnecessary for this fix.
