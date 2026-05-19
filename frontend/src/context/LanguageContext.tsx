'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Lang = 'en' | 'vi';

export const translations = {
  en: {
    // NavBar
    nav_platform: 'Platform',
    nav_features: 'Features',
    nav_projects: 'Projects',
    nav_community: 'Community',
    nav_contact: 'Contact',
    nav_login: 'Log In',
    nav_logout: 'Log Out',

    // Hero
    hero_badge: "Discover what's possible",
    hero_badge_new: 'New',
    hero_headline: 'Transform Data Quickly',
    hero_subtitle: 'Upload your information and get powerful insights right away. Work smarter and achieve goals effortlessly.',
    hero_placeholder: 'Ask any question about your data...',
    hero_credits: '60/450 credits',
    hero_upgrade: 'Upgrade',
    hero_powered: 'Powered by AI Architect',
    hero_connect: 'Connect Data',
    hero_preview: 'Preview Schema',
    hero_voice: 'Voice',
    hero_stop: 'Stop',
    hero_transcribing: 'Transcribing',
    hero_char_limit: '/3,000',
    welcome_desc: 'Convert natural language questions to SQL and get visual data insights instantly.',
    welcome_start_now: 'Get Started',
    welcome_auth_hint: 'Please sign in to access the workspace.',
    connect_hub: 'Connection Hub',
    connect_manage: 'Manage Connections',
    connect_import: 'Import New Data',
    connect_no_active: 'No Active Source',
    connect_start_querying: 'Connect to start querying',
    connect_status_active: 'Active',
    connect_share_tooltip: 'Share Connection',
    connect_delete_tooltip: 'Delete Connection',

    // Results
    result_error: 'Error',
    result_retry: '← Try Again',
    result_comparison: 'Result Comparison',
    result_ai: 'AI Result',
    result_manual: 'Manual Result',
    result_rows: 'rows',
    result_delta: 'Row delta',
    result_columns_match: 'Columns: match',
    result_columns_added: 'Columns added',
    result_columns_removed: 'Columns removed',

    // Auth
    auth_welcome: 'Welcome back!',
    auth_signin_sub: 'Sign in to access your AI Data Bridge workspace.',
    auth_create: 'Create an account',
    auth_register_sub: 'Start connecting databases and querying with natural language.',
    auth_email: 'Email address',
    auth_email_placeholder: 'name@company.com',
    auth_password: 'Password',
    auth_confirm_password: 'Confirm Password',
    auth_forgot: 'Forgot password?',
    auth_login_btn: 'Log in',
    auth_signup_btn: 'Sign up',
    auth_or: 'Or continue with',
    auth_google: 'Continue with Google',
    auth_no_account: "Don't have an account? ",
    auth_has_account: 'Already have an account? ',

    // Toast
    toast_login_required: 'Please log in to use this feature',

    // Model menu
    model_groq_core: 'Groq Core',
    model_standards: 'Standards',
    model_turbo_desc: 'Instant & Reliable',
    model_large_desc: 'Ultimate Accuracy',
    model_small_desc: 'Balanced Performance',
    model_base_desc: 'Standard Light Model',

    // Footer
    footer_tagline: 'INTELLIGENT DATA PLATFORM',
    footer_desc: 'An intelligent platform that converts natural language to SQL, enabling rapid data exploration and visual result representation through interactive charts.',
    footer_github: 'GitHub Project',
    footer_status: 'SYSTEM OPERATIONAL',
    footer_product: 'Product',
    footer_nl2sql: 'NL2SQL Query',
    footer_import: 'Data Import',
    footer_viz: 'Visualizations',
    footer_schema: 'Schema Preview',
    footer_resources: 'Resources',
    footer_api: 'API Docs',
    footer_guides: 'Guides',
    footer_source: 'Source Code',
    footer_feedback: 'Feedback',
    footer_contact: 'Contact',
    footer_rights: '© {year} Data Bridge. All rights reserved by Data Bridge Team — Saigon University.',
    footer_team: 'Toàn - Phát - Kiệt - Hiệp Team',
    
    // API Prompt Hint
    prompt_lang_hint: ' (Please explain and respond in English)',
  },

  vi: {
    // NavBar
    nav_platform: 'Nền tảng',
    nav_features: 'Tính năng',
    nav_projects: 'Dự án',
    nav_community: 'Cộng đồng',
    nav_contact: 'Liên hệ',
    nav_login: 'Đăng nhập',
    nav_logout: 'Đăng xuất',

    // Hero
    hero_badge: 'Khám phá những điều có thể',
    hero_badge_new: 'Mới',
    hero_headline: 'Biến Dữ Liệu Thành Sức Mạnh',
    hero_subtitle: 'Tải lên dữ liệu của bạn và nhận ngay những insight mạnh mẽ. Làm việc thông minh hơn và đạt mục tiêu dễ dàng hơn.',
    hero_placeholder: 'Đặt câu hỏi về dữ liệu của bạn...',
    hero_credits: '60/450 credits',
    hero_upgrade: 'Nâng cấp',
    hero_powered: 'Được hỗ trợ bởi AI Architect',
    hero_connect: 'Kết nối dữ liệu',
    hero_preview: 'Xem Schema',
    hero_voice: 'Giọng nói',
    hero_stop: 'Dừng',
    hero_transcribing: 'Đang chuyển đổi',
    hero_char_limit: '/3.000',
    welcome_desc: 'Chuyển đổi câu hỏi ngôn ngữ tự nhiên thành SQL và nhận các insight dữ liệu trực quan ngay lập tức.',
    welcome_start_now: 'Bắt đầu Ngay',
    welcome_auth_hint: 'Vui lòng đăng nhập để truy cập không gian làm việc.',
    connect_hub: 'Trung tâm kết nối',
    connect_manage: 'Quản lý kết nối',
    connect_import: 'Nhập dữ liệu mới',
    connect_no_active: 'Chưa có nguồn hoạt động',
    connect_start_querying: 'Kết nối để bắt đầu truy vấn',
    connect_status_active: 'Hoạt động',
    connect_share_tooltip: 'Chia sẻ kết nối',
    connect_delete_tooltip: 'Xóa kết nối',

    // Results
    result_error: 'Lỗi',
    result_retry: '← Thử lại',
    result_comparison: 'So sánh kết quả',
    result_ai: 'Kết quả AI',
    result_manual: 'Kết quả thủ công',
    result_rows: 'hàng',
    result_delta: 'Chênh lệch hàng',
    result_columns_match: 'Cột: khớp',
    result_columns_added: 'Cột được thêm',
    result_columns_removed: 'Cột bị xóa',

    // Auth
    auth_welcome: 'Chào mừng trở lại!',
    auth_signin_sub: 'Đăng nhập để truy cập vào không gian làm việc AI Data Bridge của bạn.',
    auth_create: 'Tạo tài khoản',
    auth_register_sub: 'Bắt đầu kết nối cơ sở dữ liệu và truy vấn bằng ngôn ngữ tự nhiên.',
    auth_email: 'Địa chỉ email',
    auth_email_placeholder: 'ten@congty.com',
    auth_password: 'Mật khẩu',
    auth_confirm_password: 'Xác nhận mật khẩu',
    auth_forgot: 'Quên mật khẩu?',
    auth_login_btn: 'Đăng nhập',
    auth_signup_btn: 'Đăng ký',
    auth_or: 'Hoặc tiếp tục với',
    auth_google: 'Tiếp tục với Google',
    auth_no_account: 'Chưa có tài khoản? ',
    auth_has_account: 'Đã có tài khoản? ',

    // Toast
    toast_login_required: 'Vui lòng đăng nhập để sử dụng tính năng này',

    // Model menu
    model_groq_core: 'Groq Core',
    model_standards: 'Tiêu chuẩn',
    model_turbo_desc: 'Nhanh & Ổn định',
    model_large_desc: 'Độ chính xác tối đa',
    model_small_desc: 'Hiệu suất cân bằng',
    model_base_desc: 'Mô hình tiêu chuẩn nhẹ',

    // Footer
    footer_tagline: 'NỀN TẢNG DỮ LIỆU THÔNG MINH',
    footer_desc: 'Nền tảng thông minh chuyển đổi ngôn ngữ tự nhiên thành SQL, cho phép khám phá dữ liệu nhanh chóng và biểu diễn kết quả trực quan thông qua biểu đồ tương tác.',
    footer_github: 'Dự án GitHub',
    footer_status: 'HỆ THỐNG HOẠT ĐỘNG TỐT',
    footer_product: 'Sản phẩm',
    footer_nl2sql: 'Truy vấn NL2SQL',
    footer_import: 'Nhập dữ liệu',
    footer_viz: 'Trực quan hóa',
    footer_schema: 'Xem trước Schema',
    footer_resources: 'Tài nguyên',
    footer_api: 'Tài liệu API',
    footer_guides: 'Hướng dẫn',
    footer_source: 'Mã nguồn',
    footer_feedback: 'Phản hồi',
    footer_contact: 'Liên hệ',
    footer_rights: '© {year} Data Bridge. Bản quyền thuộc về Nhóm Data Bridge — Đại học Sài Gòn.',
    footer_team: 'Nhóm Toàn - Phát - Kiệt - Hiệp',

    // API Prompt Hint
    prompt_lang_hint: ' (Vui lòng giải thích và trả lời bằng Tiếng Việt)',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLang: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lang') as Lang | null;
      if (saved === 'en' || saved === 'vi') setLangState(saved);
    } catch {}
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('lang', l); } catch {}
  };

  const t = (key: TranslationKey): string => translations[lang][key] ?? translations.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
