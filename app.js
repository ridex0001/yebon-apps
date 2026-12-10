/* =========================================================================
   구예본 포트폴리오 — app.js
   - 기본 데이터(DEFAULT_DATA) → localStorage 덮어쓰기 구조
   - 방문자: 카드 클릭 = 상세 모달 / 라이브 앱은 '앱 열기'
   - 관리자: ⚙️ 버튼 → 프로필·카테고리·프로젝트 편집, 내보내기, 기본값 복원
   ========================================================================= */

const STORE_KEY = 'yebon.portfolio.v1';

const ICONS = [
  ['assets/ic-dashboard.jpg', '대시보드'],
  ['assets/ic-gears.jpg', '톱니바퀴'],
  ['assets/ic-solution.jpg', '원클릭 자동화'],
  ['assets/ic-quote.jpg', '견적서'],
  ['assets/ic-car.jpg', '자동차'],
  ['assets/ic-tooth.jpg', '치아 타이머'],
  ['assets/ic-eevee.jpg', '캐릭터 타이머'],
  ['assets/ic-budget.jpg', '가계부'],
  ['assets/ic-assistant.jpg', '비서 앱'],
  ['assets/ic-chatroom.jpg', '3D 방'],
  ['assets/ic-storybook.jpg', '그림책'],
  ['assets/ic-music.jpg', '음악'],
  ['assets/ic-duck.jpg', '캐릭터'],
  ['assets/ic-senior.jpg', '시니어 앱'],
  ['assets/ic-kakao.jpg', '카톡 테마'],
];

const TINTS = [
  ['t-pink', '핑크'],
  ['t-mint', '민트'],
  ['t-sky', '스카이'],
  ['t-lav', '라벤더'],
  ['t-butter', '버터'],
  ['t-peach', '피치'],
];

const DEFAULT_DATA = {
  version: 1,
  profile: {
    name: '구예본',
    en: 'Yebon',
    role: 'AI 업무 자동화 · 생활 웹앱 메이커',
    intro: '일상의 불편함과 반복 업무를 AI로 즐겁게 해결하는 메이커입니다.',
    tags: ['#사무자동화', '#생활웹앱', '#대시보드', '#AI창작'],
    email: 'ridex.ridex.x@gmail.com',
    github: 'https://github.com/ridex0001',
    location: '경남 김해',
  },
  categories: [
    { id: 'work', name: '사무 자동화', tint: 't-sky' },
    { id: 'life', name: '생활·미니', tint: 't-pink' },
    { id: 'create', name: '창작·기타', tint: 't-lav' },
    { id: 'lab', name: '아이디어 랩', tint: 't-butter' },
  ],
  projects: [
    {
      id: 'p-ev5', title: 'EV5 내 차 어디?', category: 'life', tint: 't-pink', size: 'lg',
      icon: 'assets/ic-car.jpg', link: './ev5-parking/', status: '',
      desc: 'GPS로 주차 위치를 저장하고 카카오맵으로 바로 길찾기하는 주차 기록 앱',
      detail: '넓은 주차장에서 내 차를 찾느라 한참을 헤맨 날이 많았습니다. 현위치를 한 번에 저장하고, 층별 주차 기록을 남기고, 카카오맵 길찾기로 걸어가는 길까지 이어지게 만들었습니다. 폰 홈 화면에 설치해 두고 씁니다.',
      features: ['현위치 원터치 저장', '층별 주차 기록', '카카오맵 길찾기 연동', '홈 화면 설치(PWA)'],
      tags: ['웹앱', 'Geolocation', 'PWA'],
    },
    {
      id: 'p-tooth', title: '3D 치아 양치 타이머', category: 'life', tint: 't-sky', size: '',
      icon: 'assets/ic-tooth.jpg', link: './tooth-timer/', status: '',
      desc: '1·2·3분 선택, 양치할수록 충치가 반짝이는 하얀 치아로',
      detail: '아이가 양치를 3분 동안 재미있게 할 수 있도록 만든 타이머입니다. 시간이 흐르는 만큼 치아가 하얗게 바뀌고, 다 닦으면 칭찬이 나옵니다.',
      features: ['1·2·3분 시간 선택', '양치할수록 치아가 하얗게', '3D 화면과 귀여운 표정', '소리·진동 알림'],
      tags: ['웹앱', '3D', '타이머'],
    },
    {
      id: 'p-dash', title: '도면·구매 현황 대시보드', category: 'work', tint: 't-sky', size: 'lg',
      icon: 'assets/ic-dashboard.jpg', link: '', status: '',
      desc: '500개 가까운 엑셀 폴더를 한 번에 CSV로 바꾸고, 17열 검색과 열별 필터로 찾는 대시보드',
      detail: '매일 확인해야 하는 도면·구매 현황이 수백 개 폴더의 엑셀에 흩어져 있어, 필요한 한 줄을 찾는 데만 시간이 들었습니다. 폴더 전체를 일괄 CSV로 변환하고, 브라우저에서 바로 검색·필터하는 화면으로 정리했습니다.',
      features: ['500여 개 하위 폴더 엑셀 → CSV 일괄 변환', '17개 열 전체 검색', '열마다 엑셀식 체크박스 필터', '설치 없이 브라우저에서 바로 실행'],
      tags: ['Python', 'pandas', 'HTML 대시보드'],
    },
    {
      id: 'p-eevee', title: '이브이 양치 타이머', category: 'life', tint: 't-lav', size: '',
      icon: 'assets/ic-eevee.jpg', link: './eevee-timer/', status: '',
      desc: '3분 동안 밑그림에서 색이 차오르는 캐릭터 양치 타이머',
      detail: '3분이라는 시간을 아이가 눈으로 느낄 수 있게 만든 타이머입니다. 밑그림 위로 색이 조금씩 차오르고, 다 칠해지면 양치 완료. 다른 캐릭터 버전도 함께 만들어 두었습니다.',
      features: ['3분 카운트다운', '밑그림에 색이 차오르는 진행 표현', '캐릭터 애니메이션', '아이가 보기 좋은 큰 화면'],
      tags: ['웹앱', '애니메이션', '타이머'],
    },
    {
      id: 'p-3d', title: '우리 3D 단톡방', category: 'create', tint: 't-lav', size: 'lg',
      icon: 'assets/ic-chatroom.jpg', link: './3d-room/', status: '',
      desc: '오리지널 3D 캐릭터 5종과 함께하는 AI 미니룸 단톡방',
      detail: '직접 구상한 3D 캐릭터 5종과 4가지 방 테마로 만든 미니룸 단톡방입니다. 캐릭터끼리 주제를 두고 토론하는 장면도 있고, 대화는 브라우저에 저장됩니다. 기존 템플릿 대신 캐릭터와 방을 하나씩 직접 골라 만들었습니다.',
      features: ['오리지널 3D 캐릭터 5종', '미니룸 테마 4가지', 'Gemini 연결 AI 토론', '대화 저장과 이어 보기'],
      tags: ['웹앱', 'Three.js', 'Gemini'],
    },
    {
      id: 'p-budget', title: '나만의 가계부 & 다이어리', category: 'life', tint: 't-peach', size: '',
      icon: 'assets/ic-budget.jpg', link: './budget/', status: '',
      desc: '달력에 쓰듯 기록하고, 테마·스티커로 꾸미는 가계부',
      detail: '달력 한 칸에 하루 지출을 적고, 정산 기간 합계와 결제수단·대상자 통계를 한눈에 보는 가계부입니다. 테마와 스티커를 직접 고를 수 있어 쓰는 맛이 납니다.',
      features: ['달력형 하루 기록', '정산 기간 합계', '결제수단·대상자 태그 분석', '테마·스티커 바꾸기, 홈 화면 설치'],
      tags: ['웹앱', 'PWA', '가계부'],
    },
    {
      id: 'p-process', title: '공정관리 엑셀·파이썬 자동화', category: 'work', tint: 't-lav', size: '',
      icon: 'assets/ic-gears.jpg', link: '', status: '',
      desc: '다중 공정표 PO 매칭부터 미배포 공정표 생성, 서식 자동화까지',
      detail: '호선·PO별로 흩어진 공정표를 사람이 맞춰 보던 일을 스크립트로 옮겼습니다. 5천 행 규모의 도면준비·미배포 공정표도 서식까지 한 번에 만들어져, 반복 확인 시간이 크게 줄었습니다.',
      features: ['호선·PO 다중 매칭', '미배포 공정표 자동 생성', '셀 서식·품명 규칙 자동 적용', '매크로(.xlsm) 패키지로 배포'],
      tags: ['Python', 'openpyxl', 'Excel VBA'],
    },
    {
      id: 'p-solution', title: '사내 업무 프로세스 사무 자동화', category: 'work', tint: 't-butter', size: '',
      icon: 'assets/ic-solution.jpg', link: '', status: '',
      desc: '반복 조회·입력을 원클릭으로 줄여 주는 맞춤형 사무 자동화',
      detail: '같은 화면을 열고 같은 칸을 채우는 일을 줄이려고, 실제 업무 순서를 그대로 따라가는 자동화를 만들었습니다. 로그인부터 조회·입력까지 한 번의 클릭으로 정리되고, 처리 결과는 캡처로 남겨 확인합니다.',
      features: ['로그인·조회·입력 흐름 자동화', '단건·연속 처리 모드', '규칙을 설정 파일로 관리', '오류 시 화면 캡처로 원인 확인'],
      tags: ['Python', '업무 자동화', 'RPA'],
    },
    {
      id: 'p-quote', title: '자영업 견적서·거래명세서 자동화', category: 'work', tint: 't-mint', size: '',
      icon: 'assets/ic-quote.jpg', link: '', status: '',
      desc: '모바일·PC 양방향으로 몇 초 만에 끝나는 견적서 작성',
      detail: '자영업을 하는 친구의 견적서 작성을 도와주다가 만든 파이프라인입니다. 회사 PC에서는 눈에 띄지 않게, 폰에서는 간단한 입력만으로 완성본 엑셀을 받을 수 있게 두 가지 경로로 만들었습니다.',
      features: ['모바일 대행 작성', 'PC 스텔스 모드', '품목·수량 입력 → 완성 엑셀', '견적서와 거래명세서 동시 출력'],
      tags: ['Python', 'openpyxl', '업무 자동화'],
    },
    {
      id: 'p-dex', title: 'Dex Office (폰 안 비서실)', category: 'life', tint: 't-mint', size: '',
      icon: 'assets/ic-assistant.jpg', link: '', status: '비공개',
      desc: '할 일·영어 공부·미니앱을 한곳에 모은 나만의 오피스 홈',
      detail: '아이폰 홈 화면에 설치해 쓰는 개인 비서실입니다. 오늘 할 일, 영어 공부 기록, 자주 쓰는 미니앱을 한 화면에 모아 두고 하루를 시작합니다. 개인 기록이 담겨 있어 링크는 공개하지 않습니다.',
      features: ['4개 파트·탭 구성', '할 일·메모 저장', '미니앱 바로가기', '홈 화면 설치형 화면'],
      tags: ['웹앱', '개인 대시보드'],
    },
    {
      id: 'p-book', title: '동화 그림책 《안아줄게》', category: 'create', tint: 't-peach', size: '',
      icon: 'assets/ic-storybook.jpg', link: '', status: '',
      desc: '아이를 위해 기획하고 직접 만든 페이퍼크래프트 감성 그림책',
      detail: '꼬마 곰 모모와 엄마 곰의 이야기를 아이에게 읽어 주고 싶어 만든 그림책입니다. 수채화 버전과 종이를 겹겹이 쌓은 페이퍼크래프트 버전 두 가지로 만들었고, 인쇄용 PDF로도 뽑을 수 있습니다.',
      features: ['꼬마 곰 모모 이야기', '수채화판·페이퍼크래프트판', '인쇄용 PDF', '아이와 함께 읽는 그림책'],
      tags: ['창작', '그림책', '페이퍼크래프트'],
    },
    {
      id: 'p-music', title: 'AI 자작곡 아카이브 (ridex_00)', category: 'create', tint: 't-butter', size: '',
      icon: 'assets/ic-music.jpg', link: '', status: '',
      desc: 'Suno AI로 직접 쓰고 부른 100여 곡의 음악 기록',
      detail: '조선힙합부터 발라드까지, 가사를 직접 쓰고 Suno AI로 100여 곡을 만들었습니다. 마음에 드는 곡은 릴스·틱톡용 세로 영상으로도 제작합니다.',
      features: ['100여 곡 아카이브', '직접 쓴 가사', '조선힙합·발라드 등 다양한 장르', '릴스·틱톡 숏폼 제작'],
      tags: ['음악', 'Suno AI', '숏폼'],
    },
    {
      id: 'p-duck', title: "이모티콘 '하찮은 뚱오리의 하루'", category: 'create', tint: 't-pink', size: '',
      icon: 'assets/ic-duck.jpg', link: '', status: '',
      desc: '직접 그린 캐릭터 이모티콘과 30초 감성 릴스',
      detail: '아이패드로 직접 그린 뚱오리 캐릭터로 이모티콘 32종을 기획하고, 같은 캐릭터로 30초 감성 릴스를 만들었습니다. 그림체와 대사 톤은 직접 다듬어 시리즈의 고정 톤으로 정했습니다.',
      features: ['뚱오리 32종 기획·제작', '아이패드 손그림', '30초 시네마·릴스', '카카오 이모티콘 등록 준비'],
      tags: ['창작', '이모티콘', '릴스'],
    },
    {
      id: 'p-senior', title: '부모님 세대를 위한 간편 생활 앱', category: 'lab', tint: 't-mint', size: '',
      icon: 'assets/ic-senior.jpg', link: '', status: '구상 중',
      desc: '큰 글씨와 단순한 버튼으로 누구나 쉽게 쓰는 따뜻한 생활 도구',
      detail: '60후반~70대 부모님 세대가 스마트폰에서 길을 잃지 않도록, 한 화면에 하나씩만 보여 주는 생활 앱을 구상하고 있습니다. 복지 정보, 병원·약국, 가족 연락을 큰 글씨와 큰 버튼으로 묶는 것이 목표입니다.',
      features: ['큰 글씨·큰 버튼', '한 화면에 하나씩', '복지·생활 정보 모아 보기', '보호자 연결 기능 구상'],
      tags: ['구상 중', '접근성', '웹앱'],
    },
    {
      id: 'p-kakao', title: '오리지널 카카오톡 테마 제작', category: 'lab', tint: 't-butter', size: '',
      icon: 'assets/ic-kakao.jpg', link: '', status: '구상 중',
      desc: '직접 그린 캐릭터와 손그림 감성을 담은 카톡 테마 프로젝트',
      detail: '직접 그린 캐릭터로 대화방 배경·말풍선·아이콘을 한 세트로 묶은 카카오톡 테마를 준비하고 있습니다. 손그림 질감을 살린 시즌 버전까지 구상 중입니다.',
      features: ['손그림 캐릭터', '대화방·배경·말풍선 세트', '테마 제작·검수 절차 진행', '시즌 버전 구상'],
      tags: ['구상 중', '카카오테마', '일러스트'],
    },
  ],
};

/* ---------------- 상태 & 저장 ---------------- */
let data = loadData();
let filter = 'all';
let lastFocus = null;

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function loadData() {
  const base = clone(DEFAULT_DATA);
  let saved = null;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (e) { saved = null; }
  if (!saved || typeof saved !== 'object') return base;
  const out = {
    version: 1,
    profile: Object.assign({}, base.profile, saved.profile || {}),
    categories: Array.isArray(saved.categories) && saved.categories.length
      ? saved.categories.filter(c => c && c.id && c.name).map(c => ({ id: String(c.id), name: String(c.name), tint: c.tint || 't-sky' }))
      : base.categories,
    projects: Array.isArray(saved.projects)
      ? saved.projects.filter(p => p && p.id && p.title).map(p => ({
          id: String(p.id),
          title: String(p.title),
          category: String(p.category || ''),
          tint: TINTS.some(t => t[0] === p.tint) ? p.tint : 't-pink',
          size: p.size === 'lg' ? 'lg' : '',
          icon: typeof p.icon === 'string' ? p.icon : '',
          link: typeof p.link === 'string' ? p.link : '',
          status: typeof p.status === 'string' ? p.status : '',
          desc: typeof p.desc === 'string' ? p.desc : '',
          detail: typeof p.detail === 'string' ? p.detail : '',
          features: Array.isArray(p.features) ? p.features.map(String).filter(Boolean) : [],
          tags: Array.isArray(p.tags) ? p.tags.map(String).filter(Boolean) : [],
        }))
      : base.projects,
  };
  if (!out.categories.length) out.categories = base.categories;
  // 존재하지 않는 카테고리를 가리키는 항목은 첫 카테고리로 정리
  const ids = new Set(out.categories.map(c => c.id));
  out.projects.forEach(p => { if (!ids.has(p.category)) p.category = out.categories[0].id; });
  return out;
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    toast('저장 공간을 쓸 수 없어 저장하지 못했어요');
    return false;
  }
}

/* ---------------- 유틸 ---------------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function safeHref(u) {
  const t = String(u || '').trim();
  if (!t) return '';
  if (/^(https?:\/\/|\.{0,2}\/|#)/i.test(t)) return t;
  return '';
}

const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6"/></svg>';
const CHECK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.2 4.6 8.8 10 3.4"/></svg>';
const PENCIL = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.2 2.8l2 2-7.4 7.4-2.6.6.6-2.6z"/><path d="M9.6 4.4l2 2"/></svg>';
const TRASH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M4.6 4.5l.6 8.2h5.6l.6-8.2"/></svg>';
const GEAR = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.3"/><path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1"/></svg>';

function catOf(p) {
  return data.categories.find(c => c.id === p.category) || data.categories[0] || { id: '', name: '기타', tint: 't-sky' };
}
function countOf(catId) { return data.projects.filter(p => p.category === catId).length; }
function liveCount() { return data.projects.filter(p => safeHref(p.link)).length; }
function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

/* ---------------- 렌더 ---------------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

function renderAll() {
  renderSidebar();
  renderHero();
  renderFilters();
  renderGrid();
}

function renderSidebar() {
  const p = data.profile;
  $('#sideName').textContent = p.name || '구예본';
  $('#sideEn').textContent = p.en || 'Yebon';
  $('#sideRole').textContent = p.role || '';
  $('#sideIntro').textContent = p.intro || '';
  $('#sideTags').innerHTML = (p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('');

  const rows = [];
  if (p.email) rows.push(`<div class="contact-row"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.6 6.4 12 13l8.4-6.6"/></svg><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>`);
  if (p.github) rows.push(`<div class="contact-row"><svg viewBox="0 0 24 24"><path d="M9 19c-4 .9-4-2.2-5.5-2.7M15 21v-3.6c0-1 .1-1.5-.5-2.1 2.6-.3 5.4-1.3 5.4-5.9a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.6 1.3a12.4 12.4 0 0 0-6.6 0C5.8 2.7 4.7 3 4.7 3a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 3.3 9.4c0 4.5 2.8 5.6 5.4 5.9-.5.5-.6 1.1-.6 2.1V21"/></svg><a href="${esc(p.github)}" target="_blank" rel="noopener">github.com/${esc((p.github.split('/').filter(Boolean).pop()) || '')}</a></div>`);
  if (p.location) rows.push(`<div class="contact-row"><svg viewBox="0 0 24 24"><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/></svg><span>${esc(p.location)}</span></div>`);
  $('#contact').innerHTML = rows.join('');
  $('#contact').style.display = rows.length ? '' : 'none';
  const mailBtn = $('#mailBtn');
  if (mailBtn && p.email) mailBtn.href = 'mailto:' + p.email;

  const total = data.projects.length;
  $('#stats').innerHTML = `
    <div class="stat"><b>${total}</b><span>프로젝트</span></div>
    <div class="stat"><b>${liveCount()}</b><span>라이브 앱</span></div>
    <div class="stat"><b>${data.categories.length}</b><span>카테고리</span></div>`;
}

function renderHero() {
  const p = data.profile;
  $('#heroName').textContent = p.name || '구예본';
  const tag = $('#heroTagline');
  if (tag) tag.textContent = p.role || '';
  const role = $('#heroRole');
  if (role) role.textContent = p.location ? `${p.location}에서 만들고 있습니다` : '직접 만들고, 직접 써 보고, 다시 고칩니다';
}

function renderFilters() {
  const items = [{ id: 'all', name: '전체', n: data.projects.length }]
    .concat(data.categories.map(c => ({ id: c.id, name: c.name, n: countOf(c.id) })));
  if (!items.some(i => i.id === filter)) filter = 'all';
  $('#filters').innerHTML = items.map(i => `
    <button class="chip" role="tab" data-filter="${esc(i.id)}" aria-selected="${i.id === filter}">
      ${esc(i.name)}<span class="n">${i.n}</span>
    </button>`).join('');
}

function cardHTML(p) {
  const cat = catOf(p);
  const href = safeHref(p.link);
  const live = !!href;
  const catOptions = data.categories.map(c =>
    `<option value="${esc(c.id)}"${c.id === p.category ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  const tags = (p.tags || []).slice(0, 2).map(t => `<span>#${esc(t)}</span>`).join('');
  const art = p.icon ? `<img class="art" src="${esc(p.icon)}" alt="" decoding="async">` : '';
  return `
  <article class="card ${p.size === 'lg' ? 'lg' : ''} ${esc(p.tint)}" data-id="${esc(p.id)}" role="button" tabindex="0"
           aria-label="${esc(p.title)} — ${live ? '앱 열기' : '자세히 보기'}">
    <div class="card-tools" aria-hidden="false">
      <select class="card-move" data-move="${esc(p.id)}" aria-label="${esc(p.title)} 카테고리 이동">${catOptions}</select>
      <button type="button" data-act="edit" data-id="${esc(p.id)}" aria-label="수정">${PENCIL}</button>
      <button type="button" class="del" data-act="del" data-id="${esc(p.id)}" aria-label="삭제">${TRASH}</button>
    </div>
    <span class="badge">${live ? '<span class="live-dot"></span>' : ''}${esc(cat.name)}${p.status ? ' · ' + esc(p.status) : ''}</span>
    <h3>${esc(p.title)}</h3>
    <p class="desc">${esc(p.desc)}</p>
    <div class="foot">
      <span class="more ${live ? 'is-live' : ''}">${live ? '앱 열기' : '자세히'} ${ARROW}</span>
      <span class="mini-tags">${tags}</span>
    </div>
    ${art}
  </article>`;
}

function renderGrid() {
  const list = filter === 'all' ? data.projects : data.projects.filter(p => p.category === filter);
  const grid = $('#grid');
  const addCard = `<button type="button" class="add-card" id="addCard"><span class="plus">+</span>새 프로젝트 추가</button>`;
  if (!list.length) {
    grid.innerHTML = `<div class="empty">이 카테고리에 아직 항목이 없어요.${document.body.classList.contains('admin') ? ' 아래 + 버튼으로 새 프로젝트를 추가해 보세요.' : ''}</div>${addCard}`;
  } else {
    grid.innerHTML = list.map(cardHTML).join('') + addCard;
  }
  const active = data.categories.find(c => c.id === filter);
  const label = filter === 'all' ? '전체' : (active ? active.name : '전체');
  $('#resultCount').textContent = `${label} ${list.length}개`;
  const add = $('#addCard');
  if (add) add.addEventListener('click', () => openEditor(null));
}

/* ---------------- 모달 기반 ---------------- */
const modal = $('#modal');
const panel = $('#modalPanel');
const confirmEl = $('#confirm');
const confirmPanel = $('#confirmPanel');

function openModal(el) {
  lastFocus = document.activeElement;
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const focusable = el.querySelector('input, textarea, select, button:not(.panel-close)') || el.querySelector('button');
  if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 60);
}
function closeModal(el) {
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.overlay.open')) document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  lastFocus = null;
}
function closeAll() { [$('#modal'), $('#confirm')].forEach(el => { if (el.classList.contains('open')) closeModal(el); }); }

modal.addEventListener('click', e => {
  if (e.target === modal || e.target.closest('[data-close]')) closeModal(modal);
});
confirmEl.addEventListener('click', e => {
  if (e.target === confirmEl) confirmFromBackdrop();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (confirmEl.classList.contains('open')) confirmFromBackdrop();
    else if (modal.classList.contains('open')) closeModal(modal);
  }
});

let confirmResolve = null;
function confirmFromBackdrop() {
  if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
  closeModal(confirmEl);
}
function askConfirm({ title, body, ok = '확인', cancel = '취소', danger = false }) {
  return new Promise(resolve => {
    confirmResolve = resolve;
    confirmPanel.innerHTML = `
      <div class="confirm-body">
        <h3>${esc(title)}</h3>
        <p>${body}</p>
        <div class="form-actions">
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cfOk">${esc(ok)}</button>
          <button type="button" class="btn btn-line" id="cfCancel">${esc(cancel)}</button>
        </div>
      </div>`;
    openModal(confirmEl);
    $('#cfOk').addEventListener('click', () => { confirmResolve = null; closeModal(confirmEl); resolve(true); });
    $('#cfCancel').addEventListener('click', () => { confirmResolve = null; closeModal(confirmEl); resolve(false); });
  });
}

/* ---------------- 상세 모달 ---------------- */
function openDetail(id) {
  const p = data.projects.find(x => x.id === id);
  if (!p) return;
  const cat = catOf(p);
  const href = safeHref(p.link);
  const live = !!href;
  const art = p.icon ? `<img class="art" src="${esc(p.icon)}" alt="">` : '';
  const feats = (p.features || []).map(f => `<li><span class="check">${CHECK}</span><span>${esc(f)}</span></li>`).join('');
  const tags = (p.tags || []).map(t => `<span>#${esc(t)}</span>`).join('');
  panel.className = 'panel';
  panel.innerHTML = `
    <button type="button" class="panel-close" data-close aria-label="닫기">✕</button>
    <div class="detail-hero ${esc(p.tint)}">${art}</div>
    <div class="detail-body">
      <div class="detail-top">
        <span class="tag">${esc(cat.name)}</span>
        ${p.status ? `<span class="tag">${esc(p.status)}</span>` : ''}
        ${live ? '<span class="tag">지금 열 수 있어요</span>' : ''}
      </div>
      <h3>${esc(p.title)}</h3>
      <p class="lead">${esc(p.desc)}</p>
      ${p.detail ? `<div class="detail-note"><b>만든 배경</b>${esc(p.detail)}</div>` : ''}
      ${feats ? `<ul class="features">${feats}</ul>` : ''}
      ${tags ? `<div class="detail-tags">${tags}</div>` : ''}
      <div class="detail-actions">
        ${live ? `<a class="btn btn-primary" href="${esc(href)}" target="_blank" rel="noopener">앱 열기 ${ARROW}</a>` : ''}
        <span class="grow"></span>
        ${document.body.classList.contains('admin') ? `<button type="button" class="btn btn-line" data-edit="${esc(p.id)}">수정</button>` : ''}
        <button type="button" class="btn btn-line" data-close>닫기</button>
      </div>
    </div>`;
  openModal(modal);
  const editBtn = panel.querySelector('[data-edit]');
  if (editBtn) editBtn.addEventListener('click', () => { closeModal(modal); setTimeout(() => openEditor(id), 120); });
}

/* ---------------- 프로젝트 편집 ---------------- */
function openEditor(id) {
  const editing = id ? data.projects.find(p => p.id === id) : null;
  const p = editing || {
    id: '', title: '', category: (filter === 'all' ? data.categories[0].id : filter),
    tint: 't-pink', size: '', icon: '', link: '', status: '', desc: '', detail: '', features: [], tags: [],
  };
  const catOpts = data.categories.map(c => `<option value="${esc(c.id)}"${c.id === p.category ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  const iconOpts = ['<option value="">아이콘 없음</option>'].concat(
    ICONS.map(([src, name]) => `<option value="${esc(src)}"${src === p.icon ? ' selected' : ''}>${esc(name)}</option>`)
  ).join('');
  const tintOpts = TINTS.map(([v, n]) => `<option value="${v}"${v === p.tint ? ' selected' : ''}>${n}</option>`).join('');

  panel.className = 'panel wide';
  panel.innerHTML = `
    <button type="button" class="panel-close" data-close aria-label="닫기">✕</button>
    <form class="form" id="projForm" novalidate>
      <div class="form-head">
        <div class="kicker">${editing ? '프로젝트 수정' : '새 프로젝트'}</div>
        <h3>${editing ? '카드 내용을 고쳐요' : '새 카드를 추가해요'}</h3>
        <p>변경 내용은 이 브라우저에만 저장돼요. 저장 후에도 다른 기기에는 보이지 않아요.</p>
      </div>
      <div class="field">
        <label for="fTitle">제목</label>
        <input id="fTitle" type="text" value="${esc(p.title)}" placeholder="예: 도면·구매 현황 대시보드" maxlength="60" required>
      </div>
      <div class="field">
        <label for="fDesc">한 줄 설명 <span class="hint">카드에 보여요</span></label>
        <textarea id="fDesc" rows="2" maxlength="140" placeholder="무엇을 해결했는지 한 줄로">${esc(p.desc)}</textarea>
      </div>
      <div class="field">
        <label for="fDetail">만든 배경 <span class="hint">상세 화면에 보여요</span></label>
        <textarea id="fDetail" rows="3" placeholder="어떤 불편을 어떻게 해결했는지">${esc(p.detail)}</textarea>
      </div>
      <div class="field">
        <label for="fFeat">특징 <span class="hint">한 줄에 하나씩</span></label>
        <textarea id="fFeat" rows="3" placeholder="예: 17개 열 전체 검색">${esc((p.features || []).join('\n'))}</textarea>
      </div>
      <div class="field">
        <label for="fLink">링크 <span class="hint">없으면 비워 두세요 (./폴더/ 또는 https://)</span></label>
        <input id="fLink" type="text" value="${esc(p.link)}" placeholder="./budget/">
      </div>
      <div class="field-row">
        <div class="field">
          <label for="fCat">카테고리</label>
          <select id="fCat">${catOpts}</select>
        </div>
        <div class="field">
          <label for="fSize">카드 크기</label>
          <select id="fSize">
            <option value=""${p.size !== 'lg' ? ' selected' : ''}>보통</option>
            <option value="lg"${p.size === 'lg' ? ' selected' : ''}>크게 (가로 넓게)</option>
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="fIcon">아이콘</label>
          <select id="fIcon">${iconOpts}</select>
        </div>
        <div class="field">
          <label for="fTint">카드 색</label>
          <select id="fTint">${tintOpts}</select>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="fTags">태그 <span class="hint">쉼표로 구분</span></label>
          <input id="fTags" type="text" value="${esc((p.tags || []).join(', '))}" placeholder="웹앱, Python">
        </div>
        <div class="field">
          <label for="fStatus">상태 표시 <span class="hint">예: 구상 중 · 비공개</span></label>
          <input id="fStatus" type="text" value="${esc(p.status)}" maxlength="12" placeholder="비워 두면 표시 안 함">
        </div>
      </div>
      <div class="form-actions">
        <button type="submit" class="btn btn-rose">${editing ? '저장' : '추가하기'}</button>
        <button type="button" class="btn btn-line" data-close>취소</button>
        ${editing ? '<span class="grow"></span><button type="button" class="btn btn-danger" id="projDel">삭제</button>' : ''}
      </div>
    </form>`;
  openModal(modal);

  $('#projForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('#fTitle').value.trim();
    if (!title) { $('#fTitle').focus(); toast('제목을 입력해 주세요'); return; }
    const vals = {
      title,
      desc: $('#fDesc').value.trim(),
      detail: $('#fDetail').value.trim(),
      features: $('#fFeat').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12),
      link: $('#fLink').value.trim(),
      category: $('#fCat').value,
      size: $('#fSize').value === 'lg' ? 'lg' : '',
      icon: $('#fIcon').value,
      tint: $('#fTint').value,
      tags: $('#fTags').value.split(',').map(s => s.trim().replace(/^#/, '')).filter(Boolean).slice(0, 8),
      status: $('#fStatus').value.trim(),
    };
    if (vals.link && !safeHref(vals.link)) { $('#fLink').focus(); toast('링크는 ./폴더/ 또는 https:// 주소만 넣을 수 있어요'); return; }
    if (editing) Object.assign(editing, vals);
    else data.projects.unshift(Object.assign({ id: uid('p') }, vals));
    save(); renderAll(); closeModal(modal); toast(editing ? '수정했어요' : '새 프로젝트를 추가했어요');
  });

  if (editing) {
    $('#projDel').addEventListener('click', async () => {
      const ok = await askConfirm({
        title: `‘${editing.title}’ 카드를 삭제할까요?`,
        body: '이 브라우저에 저장된 카드가 사라져요. <b>기본값 복원</b>을 누르면 처음 상태로 돌아갑니다.',
        ok: '삭제', danger: true,
      });
      if (!ok) return;
      data.projects = data.projects.filter(x => x.id !== editing.id);
      save(); renderAll(); closeModal(modal); toast('카드를 삭제했어요');
    });
  }
}

/* ---------------- 프로필 편집 ---------------- */
function openProfileEditor() {
  const p = data.profile;
  panel.className = 'panel';
  panel.innerHTML = `
    <button type="button" class="panel-close" data-close aria-label="닫기">✕</button>
    <form class="form" id="profForm" novalidate>
      <div class="form-head">
        <div class="kicker">프로필</div>
        <h3>소개를 고쳐요</h3>
        <p>이름과 한 줄 소개, 태그는 방문자 화면에 바로 보여요.</p>
      </div>
      <div class="field-row">
        <div class="field"><label for="pfName">이름</label><input id="pfName" type="text" value="${esc(p.name)}" maxlength="20"></div>
        <div class="field"><label for="pfEn">영문 이름</label><input id="pfEn" type="text" value="${esc(p.en)}" maxlength="20"></div>
      </div>
      <div class="field"><label for="pfRole">한 줄 역할</label><input id="pfRole" type="text" value="${esc(p.role)}" maxlength="50"></div>
      <div class="field"><label for="pfIntro">한 줄 소개</label><textarea id="pfIntro" rows="2" maxlength="120">${esc(p.intro)}</textarea></div>
      <div class="field"><label for="pfTags">관심 키워드 <span class="hint">쉼표로 구분</span></label><input id="pfTags" type="text" value="${esc((p.tags || []).join(', '))}" placeholder="#사무자동화, #생활웹앱"></div>
      <div class="field-row">
        <div class="field"><label for="pfMail">이메일</label><input id="pfMail" type="email" value="${esc(p.email)}" placeholder="name@example.com"></div>
        <div class="field"><label for="pfLoc">지역</label><input id="pfLoc" type="text" value="${esc(p.location)}" maxlength="30"></div>
      </div>
      <div class="field"><label for="pfGit">GitHub 주소</label><input id="pfGit" type="url" value="${esc(p.github)}" placeholder="https://github.com/아이디"></div>
      <div class="form-actions">
        <button type="submit" class="btn btn-rose">저장</button>
        <button type="button" class="btn btn-line" data-close>취소</button>
      </div>
    </form>`;
  openModal(modal);
  $('#profForm').addEventListener('submit', e => {
    e.preventDefault();
    data.profile = {
      name: $('#pfName').value.trim() || '구예본',
      en: $('#pfEn').value.trim() || 'Yebon',
      role: $('#pfRole').value.trim(),
      intro: $('#pfIntro').value.trim(),
      tags: $('#pfTags').value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10),
      email: $('#pfMail').value.trim(),
      github: $('#pfGit').value.trim(),
      location: $('#pfLoc').value.trim(),
    };
    save(); renderAll(); closeModal(modal); toast('프로필을 저장했어요');
  });
}

/* ---------------- 카테고리 관리 ---------------- */
function openCategoryManager() {
  panel.className = 'panel';
  panel.innerHTML = `
    <button type="button" class="panel-close" data-close aria-label="닫기">✕</button>
    <div class="form">
      <div class="form-head">
        <div class="kicker">카테고리</div>
        <h3>탭과 분류를 관리해요</h3>
        <p>이름을 고치면 위 탭과 카드 배지에 바로 반영돼요.</p>
      </div>
      <ul class="cat-list" id="catList"></ul>
      <div class="cat-add">
        <input id="newCatName" type="text" placeholder="새 카테고리 이름" maxlength="20" aria-label="새 카테고리 이름">
        <button type="button" class="btn btn-primary" id="addCat">추가</button>
      </div>
      <div class="notice">카테고리를 삭제하면 그 안의 항목은 첫 번째 카테고리로 옮겨져요. 항목 자체는 지워지지 않아요.</div>
      <div class="form-actions">
        <button type="button" class="btn btn-line" data-close>닫기</button>
      </div>
    </div>`;
  openModal(modal);

  const list = $('#catList');
  list.innerHTML = data.categories.map(c => `
    <li class="cat-row" data-cat="${esc(c.id)}">
      <span class="swatch ${esc(c.tint)}" aria-hidden="true"></span>
      <input type="text" value="${esc(c.name)}" maxlength="20" aria-label="${esc(c.name)} 이름">
      <span class="count">${countOf(c.id)}</span>
      <button type="button" class="icon-btn" data-delcat="${esc(c.id)}" aria-label="${esc(c.name)} 삭제">${TRASH}</button>
    </li>`).join('');

  list.addEventListener('change', e => {
    const input = e.target.closest('input[type=text]');
    if (!input) return;
    const row = input.closest('[data-cat]');
    const cat = data.categories.find(c => c.id === row.dataset.cat);
    const name = input.value.trim();
    if (!name) { input.value = cat.name; toast('이름을 비울 수 없어요'); return; }
    cat.name = name;
    save(); renderFilters(); renderGrid();
    toast('카테고리 이름을 바꿨어요');
  });

  list.addEventListener('click', async e => {
    const btn = e.target.closest('[data-delcat]');
    if (!btn) return;
    const cat = data.categories.find(c => c.id === btn.dataset.delcat);
    const n = countOf(cat.id);
    const target = data.categories.find(c => c.id !== cat.id);
    if (!target) { toast('카테고리는 하나 이상 있어야 해요'); return; }
    const ok = await askConfirm({
      title: `‘${cat.name}’ 카테고리를 삭제할까요?`,
      body: n ? `이 안의 <b>${n}개 항목</b>은 <b>‘${esc(target.name)}’</b> 카테고리로 옮겨져요.` : '이 카테고리에는 항목이 없어요.',
      ok: '삭제', danger: true,
    });
    if (!ok) return;
    data.categories = data.categories.filter(c => c.id !== cat.id);
    data.projects.forEach(p => { if (p.category === cat.id) p.category = target.id; });
    if (filter === cat.id) filter = 'all';
    save(); renderAll(); openCategoryManager(); toast('카테고리를 삭제했어요');
  });

  $('#addCat').addEventListener('click', () => {
    const input = $('#newCatName');
    const name = input.value.trim();
    if (!name) { input.focus(); return; }
    if (data.categories.some(c => c.name === name)) { toast('같은 이름이 이미 있어요'); return; }
    const tint = TINTS[data.categories.length % TINTS.length][0];
    data.categories.push({ id: uid('c'), name, tint });
    save(); renderAll(); openCategoryManager(); toast('카테고리를 추가했어요');
  });
  $('#newCatName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#addCat').click(); } });
}

/* ---------------- 내보내기 / 복원 ---------------- */
function openExport() {
  const json = JSON.stringify(data, null, 2);
  panel.className = 'panel';
  panel.innerHTML = `
    <button type="button" class="panel-close" data-close aria-label="닫기">✕</button>
    <div class="form">
      <div class="form-head">
        <div class="kicker">설정 내보내기</div>
        <h3>지금 설정을 백업해요</h3>
        <p>이 내용을 복사해 두면 나중에 다른 기기에서도 같은 구성을 쓸 수 있어요.</p>
      </div>
      <textarea class="export-area" id="exportArea" readonly aria-label="설정 JSON">${esc(json)}</textarea>
      <div class="form-actions">
        <button type="button" class="btn btn-primary" id="copyJson">복사</button>
        <button type="button" class="btn btn-line" id="dlJson">파일로 저장</button>
        <span class="grow"></span>
        <button type="button" class="btn btn-line" data-close>닫기</button>
      </div>
    </div>`;
  openModal(modal);
  $('#copyJson').addEventListener('click', async () => {
    const area = $('#exportArea');
    try {
      await navigator.clipboard.writeText(area.value);
      toast('복사했어요');
    } catch (e) {
      area.select();
      try { document.execCommand('copy'); toast('복사했어요'); }
      catch (err) { toast('복사가 안 되면 직접 선택해 주세요'); }
    }
  });
  $('#dlJson').addEventListener('click', () => {
    const blob = new Blob([$('#exportArea').value], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    a.href = URL.createObjectURL(blob);
    a.download = `yebon-portfolio-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('파일로 저장했어요');
  });
}

async function resetDefaults() {
  const ok = await askConfirm({
    title: '기본값으로 되돌릴까요?',
    body: '이 브라우저에 저장된 수정 내용(프로필·카테고리·카드)이 모두 사라지고 처음 모습으로 돌아가요.',
    ok: '되돌리기', danger: true,
  });
  if (!ok) return;
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  data = clone(DEFAULT_DATA);
  filter = 'all';
  renderAll();
  toast('기본값으로 되돌렸어요');
}

/* ---------------- 관리자 모드 ---------------- */
async function enterAdmin() {
  const ok = await askConfirm({
    title: '관리자 모드로 편집할까요?',
    body: '방문자에게는 보이지 않는 편집 화면이 열려요. 변경 내용은 <b>이 브라우저에만</b> 저장되고, 방문자 화면은 그대로예요.',
    ok: '편집 시작', cancel: '그냥 볼게요',
  });
  if (!ok) return;
  document.body.classList.add('admin');
  renderGrid();
  toast('관리자 모드가 켜졌어요');
}
function exitAdmin() {
  document.body.classList.remove('admin');
  renderGrid();
  toast('관리자 모드를 끈 상태예요');
}

/* ---------------- 이벤트 연결 ---------------- */
$('#filters').addEventListener('click', e => {
  const chip = e.target.closest('[data-filter]');
  if (!chip) return;
  filter = chip.dataset.filter;
  renderFilters();
  renderGrid();
});

$('#grid').addEventListener('click', e => {
  const move = e.target.closest('[data-move]');
  if (move) { e.stopPropagation(); return; }
  const act = e.target.closest('[data-act]');
  if (act) {
    e.stopPropagation();
    const id = act.dataset.id;
    if (act.dataset.act === 'edit') openEditor(id);
    if (act.dataset.act === 'del') deleteProject(id);
    return;
  }
  const card = e.target.closest('.card');
  if (!card) return;
  if (document.body.classList.contains('admin')) openEditor(card.dataset.id);
  else openDetail(card.dataset.id);
});

$('#grid').addEventListener('keydown', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (document.body.classList.contains('admin')) openEditor(card.dataset.id);
    else openDetail(card.dataset.id);
  }
});

$('#grid').addEventListener('change', e => {
  const sel = e.target.closest('[data-move]');
  if (!sel) return;
  const p = data.projects.find(x => x.id === sel.dataset.move);
  if (!p || p.category === sel.value) return;
  p.category = sel.value;
  save(); renderFilters(); renderGrid();
  toast(`‘${catOf(p).name}’ 카테고리로 옮겼어요`);
});

$('#grid').addEventListener('pointerdown', e => {
  if (e.target.closest('.card-tools')) e.stopPropagation();
});

async function deleteProject(id) {
  const p = data.projects.find(x => x.id === id);
  if (!p) return;
  const ok = await askConfirm({
    title: `‘${p.title}’ 카드를 삭제할까요?`,
    body: '이 브라우저에 저장된 카드가 사라져요. <b>기본값 복원</b>으로 되돌릴 수 있어요.',
    ok: '삭제', danger: true,
  });
  if (!ok) return;
  data.projects = data.projects.filter(x => x.id !== id);
  save(); renderAll(); toast('카드를 삭제했어요');
}

$('#adminFab').addEventListener('click', enterAdmin);
$('#adminBar').addEventListener('click', e => {
  const b = e.target.closest('[data-bar]');
  if (!b) return;
  const act = b.dataset.bar;
  if (act === 'new') openEditor(null);
  if (act === 'profile') openProfileEditor();
  if (act === 'cats') openCategoryManager();
  if (act === 'export') openExport();
  if (act === 'reset') resetDefaults();
  if (act === 'exit') exitAdmin();
});
$('#sideEdit').addEventListener('click', openProfileEditor);

/* ---------------- 토스트 ---------------- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------------- 시작 ---------------- */
renderAll();
