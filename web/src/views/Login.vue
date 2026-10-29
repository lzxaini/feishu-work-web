<!--
 * @Author: lzx 1245634367@qq.com
 * @Date: 2026-08-03 22:44:29
 * @LastEditors: 17630921248 1245634367@qq.com
 * @LastEditTime: 2026-08-07 08:46:52
 * @FilePath: \feishu-work-web\web\src\views\Login.vue
 * @Description: Fuck Bug
 * 微信：lizx2066
-->
<template>
  <div class="login-wrap">
    <div class="login-ambient" aria-hidden="true"><span /><span /><span /></div>
    <main class="login-shell">
      <section class="brand-panel" aria-label="系统介绍">
        <div class="brand-name"><img src="../assets/logo.png" alt=""><strong>百士研发系统</strong></div>
        <div class="brand-message">
          <span class="brand-kicker">WORKSPACE / BEASUN</span>
          <h1>让每一份投入<br>都有清晰记录<span>。</span></h1>
          <p>项目协作、工时报送与审批，统一在这里完成。</p>
        </div>
        <div class="brand-bottom"><span>项目管理</span><span>工时记录</span><span>审批协作</span></div>
      </section>

      <section class="login-card" aria-labelledby="login-title">
        <div class="login-icon"><img src="../assets/logo.png" alt=""></div>
        <span class="login-kicker">欢迎使用</span>
        <h2 id="login-title" class="login-title">进入工作台</h2>
        <p class="login-desc">使用飞书账号安全登录</p>

        <div v-if="accessDenied" class="access-notice" role="alert">
          <span class="notice-icon" aria-hidden="true">!</span>
          <div><strong>账号暂未开通</strong><p>请联系系统管理员开通使用权限，开通后再重新登录。</p></div>
        </div>
        <div v-else class="status-area" role="status">
          <span v-if="!failed && !devLoginEnabled" class="spinner" />
          <p class="status" :class="{ 'status-error': failed }">{{ status }}</p>
        </div>

        <button v-if="failed" class="retry-btn" type="button" @click="retry">重新登录 <span aria-hidden="true">→</span></button>
        <button v-if="devLoginEnabled" class="dev-login-btn" type="button" :disabled="devLogging" @click="doDevLogin">
          {{ devLogging ? '正在登录…' : '临时登录（调试）' }}
        </button>
        <p class="login-help">登录遇到问题？请联系系统管理员</p>
      </section>
    </main>
    <p class="login-footer">© 百士电子 <span>·</span> BEASUN WORKSPACE</p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();
const status = ref('正在登录…');
const failed = ref(false);
const accessDenied = ref(false);
const devLogging = ref(false);
// 仅本地调试：VITE_DEV_LOGIN=1 时显示临时登录按钮
const devLoginEnabled = import.meta.env.VITE_DEV_LOGIN === '1';

// ---------- 环境判断 ----------
// 飞书 JSSDK 是异步注入的：不能同步读 window.tt，需结合 UA 判断环境
function getTT() {
  return (window as any).tt;
}

function isFeishuEnv() {
  if (/lark|feishu/i.test(navigator.userAgent)) return true;
  if ((window as any).h5sdk || getTT()) return true;
  return false;
}

// ---------- 登录核心 ----------
function loginWithCode(code: string) {
  failed.value = false;
  accessDenied.value = false;
  status.value = '正在验证飞书身份…';
  auth
    .loginByCode(code)
    .then(() => router.push('/'))
    .catch((e: any) => {
      failed.value = true;
      accessDenied.value = e?.response?.status === 403;
      status.value = accessDenied.value ? '' : '登录失败，请稍后重试或联系系统管理员';
    });
}

// ---------- 浏览器网页授权 OAuth ----------
// 流程：跳转飞书授权页 → 用户授权 → 跳回本页带 code → 复用 /auth/feishu/login
function startOAuth() {
  const appId = import.meta.env.VITE_FEISHU_APP_ID;
  if (!appId) {
    failed.value = true;
    status.value = '缺少 VITE_FEISHU_APP_ID 配置';
    return;
  }
  // redirect_uri 用当前域名（与飞书后台重定向 URL 精确匹配），不带路径
  const redirectUri = window.location.origin;
  const state = Math.random().toString(36).slice(2);
  localStorage.setItem('oauth_state', state);
  window.location.href =
    'https://accounts.feishu.cn/open-apis/authen/v1/authorize' +
    `?client_id=${encodeURIComponent(appId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    '&response_type=code' +
    `&state=${state}`;
}

function handleOAuthCallback(code: string, state: string | null) {
  const saved = localStorage.getItem('oauth_state');
  localStorage.removeItem('oauth_state');
  if (saved && state && state === saved) {
    loginWithCode(code);
  } else {
    // state 不匹配（如手动访问/过期），仍尝试登录；失败会给提示
    loginWithCode(code);
  }
}

// ---------- 飞书客户端内免登 ----------
function requestAuthCode() {
  const tt = getTT();
  if (!tt?.requestAuthCode) {
    failed.value = true;
    status.value = '当前环境不支持免登，正在跳转网页授权…';
    startOAuth();
    return;
  }
  tt.requestAuthCode({
    appId: import.meta.env.VITE_FEISHU_APP_ID,
    success: (res: any) => loginWithCode(res.code),
    fail: (err: any) => {
      // 桌面端/浏览器被判定 h5 场景时，降级走网页授权
      if (err?.errno === 20029) {
        startOAuth();
        return;
      }
      failed.value = true;
      status.value = '免登失败：' + (err?.errString || '未知错误');
    },
  });
}

// requestAccess 优先，低版本回退 requestAuthCode（对应 docs/04 3.1）
function requestAccess() {
  const tt = getTT();
  if (tt?.requestAccess) {
    tt.requestAccess({
      appID: import.meta.env.VITE_FEISHU_APP_ID,
      scopeList: [],
      success: (res: any) => loginWithCode(res.code),
      fail: (err: any) => {
        if (err?.errno === 103) {
          requestAuthCode();
          return;
        }
        if (err?.errno === 20029) {
          // h5 case（桌面端常见）：降级走网页授权
          startOAuth();
          return;
        }
        failed.value = true;
        status.value = '免登失败：' + (err?.errString || '未知错误');
      },
    });
  } else {
    requestAuthCode();
  }
}

function startLogin() {
  const h5sdk = (window as any).h5sdk;
  const tt = getTT();
  if (h5sdk?.ready) {
    // 新版 JSSDK：等 SDK 就绪后再调免登
    h5sdk.ready(() => requestAccess());
  } else if (tt) {
    // SDK 已注入
    requestAccess();
  } else {
    // 兼容旧版：监听 ttready 事件
    const onReady = () => {
      document.removeEventListener('ttready', onReady);
      requestAccess();
    };
    document.addEventListener('ttready', onReady);
  }
}

// 重新登录：客户端内重试免登，浏览器重新发起授权
function retry() {
  failed.value = false;
  accessDenied.value = false;
  status.value = '正在重新登录…';
  if (isFeishuEnv()) requestAccess();
  else startOAuth();
}

// 临时登录：一键以管理员身份进入（仅本地调试，后端 DEV_LOGIN_ENABLED=1）
async function doDevLogin() {
  devLogging.value = true;
  failed.value = false;
  accessDenied.value = false;
  status.value = '临时登录中…';
  try {
    await auth.loginDev();
    router.push('/');
  } catch (e: any) {
    failed.value = true;
    accessDenied.value = e?.response?.status === 403;
    status.value = accessDenied.value ? '' : '临时登录失败，请检查调试登录配置';
  } finally {
    devLogging.value = false;
  }
}

onMounted(() => {
  if (auth.token) {
    router.push('/');
    return;
  }

  // 1) OAuth 授权回调（浏览器跳回，URL 带 code）
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (code) {
    handleOAuthCallback(code, params.get('state'));
    return;
  }

  // 2) 浏览器直接访问 → 网页授权
  if (!isFeishuEnv()) {
    if (devLoginEnabled) {
      // 本地调试模式：不自动跳转，停留在登录页等用户点"临时登录"或 OAuth
      status.value = '调试模式：可点击下方「临时登录」直接进入系统';
      return;
    }
    startOAuth();
    return;
  }

  // 3) 飞书客户端内 → 免登
  status.value = '正在飞书免登中…';
  startLogin();
});
</script>
<style scoped>
.login-wrap {
  position: relative;
  display: flex;
  min-height: 100dvh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 44px 24px 24px;
  background: #f3f7fb;
}
.login-ambient { position: absolute; inset: 0; overflow: hidden; pointer-events: none; background: radial-gradient(circle at 20% 10%, #e3f0ff, transparent 38%), radial-gradient(circle at 90% 90%, #e6f7f1, transparent 40%); }
.login-ambient::after { content: ''; position: absolute; inset: 0; opacity: .4; background-image: radial-gradient(#91acc044 1px, transparent 1px); background-size: 32px 32px; }
.login-ambient span { position: absolute; width: 34vw; height: 34vw; border-radius: 50%; filter: blur(65px); background: #9ac6f766; animation: float 20s ease-in-out infinite alternate; }
.login-ambient span:nth-child(1) { top: -16%; left: -9%; }
.login-ambient span:nth-child(2) { right: -12%; bottom: -25%; background: #9de4d566; animation-delay: -8s; }
.login-ambient span:nth-child(3) { left: 44%; bottom: -32%; background: #c9bef566; animation-delay: -13s; }
@keyframes float { to { transform: translate3d(8%, 10%, 0) scale(1.15); } }
.login-shell { position: relative; display: grid; grid-template-columns: 1.08fr 1fr; width: min(100%, 900px); min-height: 490px; overflow: hidden; border: 1px solid #dbe6ef; border-radius: 24px; background: #fff; box-shadow: 0 24px 70px #2c56711a; }
.brand-panel { display: flex; flex-direction: column; justify-content: space-between; padding: 34px 42px; color: #fff; background: radial-gradient(circle at 95% 5%, #315c85, transparent 48%), linear-gradient(145deg, #162b43, #22486b); }
.brand-name { display: flex; align-items: center; gap: 10px; font-size: 15px; letter-spacing: .03em; }
.brand-name img { width: 31px; height: 31px; border-radius: 50%; background: #fff; }
.brand-message { margin: auto 0; }
.brand-kicker,.login-kicker { color: #83d5b3; font-size: 11px; font-weight: 700; letter-spacing: .16em; }
.brand-message h1 { margin: 20px 0 16px; font-size: clamp(29px, 3vw, 42px); line-height: 1.22; letter-spacing: -.04em; }
.brand-message h1 span { color: #82d4b5; }
.brand-message p { margin: 0; color: #b9cee0; font-size: 13px; line-height: 1.8; }
.brand-bottom { display: flex; gap: 8px; flex-wrap: wrap; }
.brand-bottom span { padding: 6px 10px; border: 1px solid #ffffff30; border-radius: 999px; color: #d0deea; font-size: 11px; }
.login-card { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 52px clamp(28px, 5vw, 66px); }
.login-icon { display: grid; place-items: center; width: 48px; height: 48px; margin-bottom: 30px; border: 1px solid #dce9f3; border-radius: 14px; background: #f4f8fc; }
.login-icon img { width: 33px; height: 33px; }
.login-kicker { color: #527b9b; }
.login-title { margin: 10px 0 6px; color: #1e354a; font-size: 30px; font-weight: 700; }
.login-desc { margin: 0 0 27px; color: #8293a2; font-size: 13px; }
.status-area { display: flex; align-items: center; gap: 10px; min-height: 52px; width: 100%; padding: 13px 14px; border: 1px solid #e5edf3; border-radius: 10px; background: #f7fafc; }
.spinner { flex: none; width: 16px; height: 16px; border: 2px solid #c9dfef; border-top-color: #0066cc; border-radius: 50%; animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.status { margin: 0; color: #647b8f; font-size: 12px; line-height: 1.5; }
.status-error { color: #b44d4d; }
.access-notice { display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 16px; border: 1px solid #f1dcb2; border-radius: 12px; background: #fff9ec; }
.notice-icon { display: grid; place-items: center; flex: none; width: 22px; height: 22px; border-radius: 50%; background: #f4bd59; color: #583b0d; font-size: 13px; font-weight: 700; }
.access-notice strong { color: #74501a; font-size: 14px; }
.access-notice p { margin: 5px 0 0; color: #92764d; font-size: 12px; line-height: 1.65; }
.retry-btn,.dev-login-btn { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 43px; margin-top: 18px; padding: 0 16px; border: 1px solid #0066cc; border-radius: 9px; background: #0066cc; color: white; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.retry-btn:hover,.dev-login-btn:hover { background: #0058b0; }
.dev-login-btn { justify-content: center; border-color: #d4e2ed; background: #f4f8fc; color: #2a6089; }
.dev-login-btn:hover { background: #e8f2fa; }
.dev-login-btn:disabled { cursor: wait; opacity: .6; }
.login-help { margin: 24px 0 0; color: #9aabb8; font-size: 11px; }
.login-footer { position: relative; margin: 22px 0 0; color: #9aafbf; font-size: 11px; letter-spacing: .05em; }
.login-footer span { margin: 0 6px; }
button:focus-visible { outline: 3px solid #80b9e5; outline-offset: 3px; }
@media (max-width: 720px) {
  .login-wrap { justify-content: safe center; overflow-y: auto; padding: 28px 16px; }
  .login-shell { grid-template-columns: 1fr; flex: none; max-width: 420px; min-height: 0; border-radius: 20px; }
  .brand-panel { align-items: center; min-height: 164px; padding: 22px 20px 24px; text-align: center; }
  .brand-name { justify-content: center; font-size: 13px; }
  .brand-message { margin: 19px 0 0; }
  .brand-kicker,.brand-bottom { display: none; }
  .brand-message h1 { margin: 0 0 7px; font-size: clamp(20px, 5.5vw, 24px); }
  .brand-message h1 br { display: none; }
  .brand-message p { font-size: 11px; }
  .login-card { align-items: center; padding: 30px 24px 34px; text-align: center; }
  .login-icon { display: none; }
  .login-title { margin-top: 8px; font-size: 25px; }
  .login-desc { margin-bottom: 24px; }
  .status-area { justify-content: center; text-align: center; }
  .access-notice { text-align: left; }
  .login-help { margin-top: 22px; }
  .login-footer { flex: none; max-width: 420px; margin-top: 20px; text-align: center; }
  .login-ambient span { width: 80vw; height: 80vw; filter: blur(40px); }
}
@media (prefers-reduced-motion: reduce) { .login-ambient span,.spinner { animation: none; } }
</style>
