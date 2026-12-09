// Hand written dictionaries of the admin (BR7.1 to BR7.3). Error texts are looked up by the stable
// error code of the API; the text of an API error is never shown.

export type Lang = 'vi' | 'en';

export const vi = {
  'app.name': 'Portfolio admin',
  'common.loading': 'Đang tải…',
  'common.retry': 'Thử lại',
  'lang.label': 'Ngôn ngữ',
  'login.title': 'Đăng nhập quản trị',
  'login.email': 'Email',
  'login.password': 'Mật khẩu',
  'login.submit': 'Tiếp tục',
  'login.submitting': 'Đang xử lý…',
  'login.emailRequired': 'Nhập email.',
  'login.passwordRequired': 'Nhập mật khẩu.',
  'login.loggedOut': 'Bạn đã đăng xuất.',
  'login.networkError': 'Không kết nối được tới máy chủ. Kiểm tra mạng rồi thử lại.',
  'api.unreachable.title': 'Không kết nối được API',
  'api.unreachable.body':
    'Trang quản trị không nhận được phản hồi đúng từ API. Thử lại sau ít phút.',
  'api.notEnabled.title': 'Chưa bật đăng nhập quản trị',
  'api.notEnabled.body':
    'API chưa bật đăng nhập quản trị (AdminAuth__Enabled). Bật cờ này rồi tải lại trang.',
  'shell.greeting': 'Xin chào, {email}',
  'shell.greetingLoading': 'Đang tải thông tin tài khoản',
  'shell.loadFailed': 'Không tải được thông tin tài khoản.',
  'shell.account': 'Tài khoản',
  'shell.logout': 'Đăng xuất',
  'shell.loggingOut': 'Đang đăng xuất…',
  'shell.logoutFailed': 'Không đăng xuất được. Thử lại.',
  'error.invalid_credentials': 'Email hoặc mật khẩu không đúng.',
  'error.validation_failed': 'Thông tin chưa hợp lệ. Kiểm tra email và mật khẩu.',
  'error.forbidden': 'Yêu cầu bị từ chối.',
  'error.request_too_large': 'Dữ liệu gửi lên quá lớn.',
  'error.bad_request': 'Yêu cầu không hợp lệ.',
  'error.session_expired': 'Phiên đăng nhập đã hết hạn. Đăng nhập lại.',
  'error.unauthenticated': 'Bạn chưa đăng nhập.',
  'error.internal_error': 'Máy chủ gặp lỗi. Thử lại sau.',
  'error.rate_limited': 'Quá nhiều yêu cầu. Thử lại sau ít phút.',
  'error.generic': 'Đã xảy ra lỗi. Thử lại sau.',
} as const;

export type MessageKey = keyof typeof vi;

export const en: Record<MessageKey, string> = {
  'app.name': 'Portfolio admin',
  'common.loading': 'Loading…',
  'common.retry': 'Try again',
  'lang.label': 'Language',
  'login.title': 'Admin sign in',
  'login.email': 'Email',
  'login.password': 'Password',
  'login.submit': 'Continue',
  'login.submitting': 'Working…',
  'login.emailRequired': 'Enter your email.',
  'login.passwordRequired': 'Enter your password.',
  'login.loggedOut': 'You have been signed out.',
  'login.networkError': 'Cannot reach the server. Check your connection and try again.',
  'api.unreachable.title': 'Cannot reach the API',
  'api.unreachable.body':
    'The admin did not get a valid answer from the API. Try again in a few minutes.',
  'api.notEnabled.title': 'Admin sign in is not enabled',
  'api.notEnabled.body':
    'The API has not enabled admin sign in (AdminAuth__Enabled). Turn the flag on and reload the page.',
  'shell.greeting': 'Hello, {email}',
  'shell.greetingLoading': 'Loading account details',
  'shell.loadFailed': 'Could not load the account details.',
  'shell.account': 'Account',
  'shell.logout': 'Sign out',
  'shell.loggingOut': 'Signing out…',
  'shell.logoutFailed': 'Could not sign out. Try again.',
  'error.invalid_credentials': 'The email or password is not correct.',
  'error.validation_failed': 'Some details are not valid. Check the email and password.',
  'error.forbidden': 'The request was refused.',
  'error.request_too_large': 'The data sent is too large.',
  'error.bad_request': 'The request is not valid.',
  'error.session_expired': 'Your session has expired. Sign in again.',
  'error.unauthenticated': 'You are not signed in.',
  'error.internal_error': 'The server had a problem. Try again later.',
  'error.rate_limited': 'Too many requests. Try again in a few minutes.',
  'error.generic': 'Something went wrong. Try again later.',
};

export const dictionaries: Record<Lang, Record<MessageKey, string>> = { vi, en };
