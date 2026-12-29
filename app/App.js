/* 오피니 앱 — 웹(team.earningplace.kr) 화면을 그대로 띄우는 껍데기
   · 화면·기능은 웹에서 고치면 앱에 바로 반영 (스토어 업데이트 필요 없음)
   · 앱이 하는 일: 카톡 링크를 앱으로 열기 · 뒤로가기 · 전화/문자/카톡 같은 바깥 링크 열기 · 폰 알림 토큰 전달 */
import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { WebView } from 'react-native-webview';

const HOST = 'team.earningplace.kr';
const HOME = `https://${HOST}/hq/?app=1`;
// 우리 화면(같은 사이트)은 앱 안에서, 나머지(전화·문자·카톡·지도·드라이브 등)는 밖에서
const inside = u => { try { const x = new URL(u); return x.hostname === HOST || x.hostname.endsWith('.supabase.co'); } catch { return false; } };
const toInApp = u => { if (!u) return null; if (u.startsWith('opini://')) return `https://${HOST}/` + u.replace('opini://', ''); return inside(u) ? u : null; };

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }) });

async function pushToken() {
  try {
    if (!Device.isDevice) return null;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return null;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: '오피니 알림', importance: Notifications.AndroidImportance.HIGH });
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId;
    return (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
  } catch { return null; }
}

export default function App() {
  const web = useRef(null);
  const [url, setUrl] = useState(null);
  const [canBack, setCanBack] = useState(false);
  const [token, setToken] = useState(null);

  // 처음 열 주소: 카톡 링크로 열었으면 그 주소, 아니면 HQ
  useEffect(() => { Linking.getInitialURL().then(u => setUrl(toInApp(u) || HOME)); }, []);
  // 앱이 켜져 있을 때 링크/알림을 누르면 그 화면으로
  useEffect(() => {
    const a = Linking.addEventListener('url', ({ url: u }) => { const t = toInApp(u); if (t) setUrl(t + (t.includes('#') ? '' : '')); });
    const b = Notifications.addNotificationResponseReceivedListener(r => { const t = toInApp(r?.notification?.request?.content?.data?.url); if (t) setUrl(t); });
    return () => { a.remove(); b.remove(); };
  }, []);
  // 안드로이드 뒤로가기 = 화면 뒤로
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { if (canBack && web.current) { web.current.goBack(); return true; } return false; }); return () => h.remove(); }, [canBack]);
  useEffect(() => { pushToken().then(setToken); }, []);
  // 알림 토큰을 웹에 알려줌 → 웹이 로그인한 사람에게 저장
  useEffect(() => { if (token && web.current) web.current.injectJavaScript(`window.OPINI_PUSH=${JSON.stringify(token)};window.dispatchEvent(new Event('opinipush'));true;`); }, [token]);

  if (!url) return <View style={s.load}><ActivityIndicator /></View>;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.wrap} edges={['top']}>
        <StatusBar style="dark" />
        <WebView
          key={url}
          ref={web}
          source={{ uri: url }}
          style={s.wrap}
          applicationNameForUserAgent="OpiniApp/1.0"
          injectedJavaScriptBeforeContentLoaded={`window.OPINI_APP=${JSON.stringify(Platform.OS)};${token ? `window.OPINI_PUSH=${JSON.stringify(token)};` : ''}true;`}
          javaScriptEnabled domStorageEnabled sharedCookiesEnabled thirdPartyCookiesEnabled
          allowsBackForwardNavigationGestures pullToRefreshEnabled
          allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false}
          allowFileAccess setSupportMultipleWindows={false}
          startInLoadingState renderLoading={() => <View style={s.load}><ActivityIndicator /></View>}
          onNavigationStateChange={n => setCanBack(n.canGoBack)}
          onShouldStartLoadWithRequest={r => { if (inside(r.url) || r.url.startsWith('about:') || r.url.startsWith('blob:') || r.url.startsWith('data:')) return true; Linking.openURL(r.url).catch(() => {}); return false; }}
          onLoadEnd={() => { if (token && web.current) web.current.injectJavaScript(`window.OPINI_PUSH=${JSON.stringify(token)};window.dispatchEvent(new Event('opinipush'));true;`); }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({ wrap: { flex: 1, backgroundColor: '#F4F6FA' }, load: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F6FA' } });
