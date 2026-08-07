/**
 * Home dashboard empty state: shown when the user has no tasks at all. A tall
 * centered space below the week strip that plays the animated hero
 * illustration (`assets/home-page-animated.svg`).
 *
 * The SVG animates with SMIL (`<animate>`, `<animateTransform>`, `<set>`),
 * which react-native-svg's SvgXml parser doesn't render, so the raw SVG is
 * played in a transparent WebView instead. react-native-webview has no web
 * implementation, so on web the empty state keeps its layout without the art.
 */
import { Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { HOME_PAGE_SVG } from '@/utils/home-page-animated.generated';

const ART_SIZE = 240;

/** Minimal HTML shell so the SVG fills the WebView on a transparent canvas. */
const ART_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
      svg { width: 100%; height: 100%; display: block; }
    </style>
  </head>
  <body>${HOME_PAGE_SVG}</body>
</html>`;

export function HomeEmptyState() {
  // WebView only exists on iOS/Android; keep the empty-state spacing on web.
  if (Platform.OS === 'web') {
    return <View className="items-center justify-center min-h-[360px] py-12" />;
  }

  return (
    <View className="items-center justify-center min-h-[360px] py-12">
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <WebView
          source={{ html: ART_HTML }}
          style={{ width: ART_SIZE, height: ART_SIZE, backgroundColor: 'transparent' }}
          containerStyle={{ backgroundColor: 'transparent' }}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          pointerEvents="none"
          originWhitelist={['*']}
        />
      </View>
    </View>
  );
}
