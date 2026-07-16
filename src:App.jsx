import { useState, useEffect, useMemo, useRef } from "react";
import { Plus, X, Check, Trash2, Snowflake, Droplets, Sun, AlertTriangle, Search, Camera, Loader2, ScanLine, RefreshCw, Receipt, Edit3, ClipboardList, ChevronRight, Minus } from "lucide-react";
import { createWorker } from "tesseract.js";

// ---------- 색상 토큰 (iOS 시스템 색상 기반) ----------
const COLORS = {
  bg: "#F2F2F7",
  surface: "#FFFFFF",
  ink: "#1C1C1E",
  inkSoft: "#6E6E73",
  inkFaint: "#AEAEB2",
  border: "#E5E5EA",
  primary: "#007AFF",
  primarySoft: "#E8F2FF",
  cold: "#32ADE6",
  coldSoft: "#E3F4FB",
  freeze: "#5E5CE6",
  freezeSoft: "#EBEAFC",
  pantry: "#A2845E",
  pantrySoft: "#F2ECE3",
  fresh: "#34C759",
  freshSoft: "#E7F8EC",
  soon: "#C98F00",
  soonSoft: "#FFF3D6",
  urgent: "#FF9500",
  urgentSoft: "#FFEEDB",
  expired: "#FF3B30",
  expiredSoft: "#FFEAE9",
};

// ---------- 기본 품목 DB (품목명 → 카테고리 / 기본 보관일수) ----------
const DEFAULT_DB = [
  { name: "우유", category: "냉장", days: 7 },
  { name: "계란", category: "냉장", days: 21 },
  { name: "두부", category: "냉장", days: 7 },
  { name: "김치", category: "냉장", days: 30 },
  { name: "요거트", category: "냉장", days: 14 },
  { name: "상추", category: "냉장", days: 5 },
  { name: "시금치", category: "냉장", days: 3 },
  { name: "깻잎", category: "냉장", days: 7 },
  { name: "돼지고기", category: "냉장", days: 3 },
  { name: "소고기", category: "냉장", days: 4 },
  { name: "닭고기", category: "냉장", days: 2 },
  { name: "생선", category: "냉장", days: 2 },
  { name: "치즈", category: "냉장", days: 14 },
  { name: "버터", category: "냉장", days: 30 },
  { name: "반찬", category: "냉장", days: 5 },
  { name: "무", category: "냉장", days: 14 },
  { name: "당근", category: "냉장", days: 21 },
  { name: "오이", category: "냉장", days: 7 },
  { name: "파", category: "냉장", days: 10 },
  { name: "만두", category: "냉동", days: 60 },
  { name: "냉동밥", category: "냉동", days: 30 },
  { name: "아이스크림", category: "냉동", days: 90 },
  { name: "냉동피자", category: "냉동", days: 60 },
  { name: "냉동새우", category: "냉동", days: 60 },
  { name: "다진고기", category: "냉동", days: 30 },
  { name: "냉동채소", category: "냉동", days: 60 },
  { name: "쌀", category: "실온", days: 180 },
  { name: "감자", category: "실온", days: 30 },
  { name: "고구마", category: "실온", days: 14 },
  { name: "양파", category: "실온", days: 30 },
  { name: "마늘", category: "실온", days: 60 },
  { name: "바나나", category: "실온", days: 5 },
  { name: "통조림", category: "실온", days: 365 },
  { name: "라면", category: "실온", days: 180 },
  { name: "식용유", category: "실온", days: 180 },
  { name: "쪽파", category: "냉장", days: 10 },
  { name: "삼겹살", category: "냉장", days: 3 },
  { name: "새송이버섯", category: "냉장", days: 7 },
  { name: "버섯", category: "냉장", days: 7 },
  { name: "방풍나물", category: "냉장", days: 3 },
  { name: "미나리", category: "냉장", days: 3 },
  { name: "콩나물", category: "냉장", days: 3 },
  { name: "애호박", category: "냉장", days: 7 },
  { name: "브로콜리", category: "냉장", days: 7 },
  { name: "양배추", category: "냉장", days: 14 },
  { name: "토마토", category: "냉장", days: 7 },
  { name: "고추", category: "냉장", days: 10 },
  { name: "사과", category: "냉장", days: 21 },
  { name: "배", category: "냉장", days: 21 },
  { name: "딸기", category: "냉장", days: 5 },
  { name: "포도", category: "냉장", days: 7 },
  { name: "수박", category: "실온", days: 7 },
  { name: "빵", category: "실온", days: 4 },
  { name: "떡", category: "냉장", days: 3 },
  { name: "맥주", category: "실온", days: 180 },
  { name: "생수", category: "실온", days: 365 },
  { name: "클라우드", category: "실온", days: 180 },
  { name: "카스", category: "실온", days: 180 },
  { name: "테라", category: "실온", days: 180 },
  { name: "하이트", category: "실온", days: 180 },
  { name: "필라이트", category: "실온", days: 180 },
  { name: "칭따오", category: "실온", days: 180 },
  { name: "아사히", category: "실온", days: 180 },
  { name: "하이네켄", category: "실온", days: 180 },
];

const CATEGORY_META = {
  냉장: { icon: Droplets, color: COLORS.cold, soft: COLORS.coldSoft, label: "냉장" },
  냉동: { icon: Snowflake, color: COLORS.freeze, soft: COLORS.freezeSoft, label: "냉동" },
  실온: { icon: Sun, color: COLORS.pantry, soft: COLORS.pantrySoft, label: "실온" },
};

// ---------- 품목명 → 대표 이모지 (이미지 대용, 오프라인에서도 즉시 표시) ----------
const FOOD_EMOJI = {
  우유: "🥛", 계란: "🥚", 두부: "🧊", 김치: "🥬", 요거트: "🥣",
  상추: "🥬", 시금치: "🥬", 깻잎: "🌿", 돼지고기: "🥩", 소고기: "🥩",
  닭고기: "🍗", 생선: "🐟", 치즈: "🧀", 버터: "🧈", 반찬: "🍱",
  무: "🥕", 당근: "🥕", 오이: "🥒", 파: "🌱", 쪽파: "🌱",
  만두: "🥟", 냉동밥: "🍚", 아이스크림: "🍦", 냉동피자: "🍕", 냉동새우: "🍤",
  다진고기: "🥩", 냉동채소: "🥦", 쌀: "🍚", 감자: "🥔", 고구마: "🍠",
  양파: "🧅", 마늘: "🧄", 바나나: "🍌", 통조림: "🥫", 라면: "🍜",
  식용유: "🫗", 삼겹살: "🥓", 버섯: "🍄", 새송이버섯: "🍄", 방풍나물: "🌿",
  미나리: "🌿", 사과: "🍎", 배: "🍐", 딸기: "🍓", 포도: "🍇",
  수박: "🍉", 토마토: "🍅", 브로콜리: "🥦", 양배추: "🥬", 애호박: "🥒",
  고추: "🌶️", 콩나물: "🌱", 참치: "🐟", 맥주: "🍺", 물: "💧", 생수: "💧",
  클라우드: "🍺", 카스: "🍺", 테라: "🍺", 하이트: "🍺", 필라이트: "🍺",
  칭따오: "🍺", 아사히: "🍺", 하이네켄: "🍺",
  빵: "🍞", 떡: "🍡",
};

const CATEGORY_DEFAULT_EMOJI = { 냉장: "🥗", 냉동: "🧊", 실온: "🥫" };

function getEmoji(name, category) {
  const key = Object.keys(FOOD_EMOJI).find((k) => namesMatch(k, name));
  if (key) return FOOD_EMOJI[key];
  return CATEGORY_DEFAULT_EMOJI[category] || "🍽️";
}

function todayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function isoDaysAgo(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// 영수증 텍스트에서 구매일을 찾아 ISO 형식(YYYY-MM-DD)으로 반환한다.
// "2026-07-11", "2026.07.11", "2026년 7월 11일" 등의 형식을 인식한다.
// 찾지 못하면 null을 반환한다.
function extractPurchaseDate(text) {
  if (!text) return null;
  const match = text.match(/(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]?\s*(\d{1,2})/);
  if (!match) return null;
  const [, y, m, d] = match;
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  // 유효한 날짜인지 간단히 검증
  const candidate = new Date(`${y}-${mm}-${dd}T00:00:00`);
  if (Number.isNaN(candidate.getTime())) return null;
  return `${y}-${mm}-${dd}`;
}

// 데모용 예시 품목 (여유/임박/당일/폐기 상태가 고루 섞이도록 구성)
const DEMO_ITEMS = [
  { id: "demo-1", name: "삼겹살", category: "냉장", purchaseDate: isoDaysAgo(4), shelfLifeDays: 3 },
  { id: "demo-2", name: "우유", category: "냉장", purchaseDate: isoDaysAgo(6), shelfLifeDays: 7 },
  { id: "demo-3", name: "계란", category: "냉장", purchaseDate: isoDaysAgo(3), shelfLifeDays: 21 },
  { id: "demo-4", name: "상추", category: "냉장", purchaseDate: isoDaysAgo(3), shelfLifeDays: 5 },
  { id: "demo-5", name: "김치", category: "냉장", purchaseDate: isoDaysAgo(27), shelfLifeDays: 30 },
  { id: "demo-6", name: "냉동만두", category: "냉동", purchaseDate: isoDaysAgo(10), shelfLifeDays: 60 },
  { id: "demo-7", name: "아이스크림", category: "냉동", purchaseDate: isoDaysAgo(1), shelfLifeDays: 90 },
  { id: "demo-8", name: "양파", category: "실온", purchaseDate: isoDaysAgo(29), shelfLifeDays: 30 },
  { id: "demo-9", name: "감자", category: "실온", purchaseDate: isoDaysAgo(32), shelfLifeDays: 30 },
  { id: "demo-10", name: "바나나", category: "실온", purchaseDate: isoDaysAgo(6), shelfLifeDays: 5 },
];

function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d;
}

function daysLeftFrom(purchaseDate, shelfLifeDays) {
  const expiry = addDays(purchaseDate, shelfLifeDays - 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = expiry.getTime() - today.getTime();
  return Math.round(diffMs / 86400000);
}

function getStatus(daysLeft) {
  if (daysLeft < 0) return { key: "expired", label: "폐기 필요", color: COLORS.expired, soft: COLORS.expiredSoft };
  if (daysLeft === 0) return { key: "urgent", label: "오늘까지", color: COLORS.urgent, soft: COLORS.urgentSoft };
  if (daysLeft <= 2) return { key: "soon", label: `D-${daysLeft}`, color: COLORS.soon, soft: COLORS.soonSoft };
  return { key: "fresh", label: `D-${daysLeft}`, color: COLORS.fresh, soft: COLORS.freshSoft };
}

function FridgeLogo() {
  return (
    <div style={{ width: 26, height: 34, position: "relative" }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          width: 26,
          height: 13,
          borderRadius: "6px 6px 2px 2px",
          background: COLORS.freeze,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 15,
          width: 26,
          height: 19,
          borderRadius: "2px 2px 6px 6px",
          background: COLORS.cold,
        }}
      />
      <div style={{ position: "absolute", top: 4, left: 4, width: 3, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.8)" }} />
      <div style={{ position: "absolute", top: 20, left: 4, width: 3, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.8)" }} />
    </div>
  );
}

function FreshnessBar({ purchaseDate, shelfLifeDays, daysLeft, color }) {
  const elapsed = shelfLifeDays - daysLeft;
  const pct = Math.min(100, Math.max(0, (elapsed / shelfLifeDays) * 100));
  return (
    <div style={{ width: "100%" }}>
      <div style={{ height: 6, borderRadius: 999, background: "#EEF2EF", overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: color,
            borderRadius: 999,
            transition: "width 0.4s ease",
          }}
        />
      </div>
    </div>
  );
}

function ItemCard({ item, onConsume, onDiscard }) {
  const daysLeft = daysLeftFrom(item.purchaseDate, item.shelfLifeDays);
  const status = getStatus(daysLeft);
  const meta = CATEGORY_META[item.category];
  const emoji = getEmoji(item.name, item.category);

  return (
    <div
      style={{
        background: COLORS.surface,
        borderRadius: 14,
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 0 0 0.5px rgba(0,0,0,0.04)",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: meta.soft,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              fontSize: 19,
              position: "relative",
            }}
          >
            <span role="img" aria-label={item.category}>{emoji}</span>
            <div
              style={{
                position: "absolute",
                bottom: -3,
                right: -3,
                width: 15,
                height: 15,
                borderRadius: 999,
                background: meta.color,
                border: `1.5px solid ${COLORS.surface}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <meta.icon size={8.5} color="#fff" strokeWidth={3} />
            </div>
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: COLORS.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {item.name}
            </div>
            <div style={{ fontSize: 12, color: COLORS.inkFaint, marginTop: 1 }}>
              구매일 {item.purchaseDate.slice(5).replace("-", ".")} · 보관 {item.shelfLifeDays}일
            </div>
          </div>
        </div>
        <div
          style={{
            fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif",
            fontWeight: 700,
            fontSize: 13,
            color: status.color,
            background: status.soft,
            borderRadius: 999,
            padding: "4px 10px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {status.label}
        </div>
      </div>

      <FreshnessBar shelfLifeDays={item.shelfLifeDays} daysLeft={daysLeft} color={status.color} />

      <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
        <button
          onClick={() => onConsume(item.id)}
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            padding: "8px 0",
            borderRadius: 10,
            border: "none",
            background: COLORS.freshSoft,
            color: COLORS.fresh,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <Check size={14} /> 다 먹었어요
        </button>
        <button
          onClick={() => onDiscard(item.id)}
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            padding: "8px 0",
            borderRadius: 10,
            border: "none",
            background: "#F3F3F1",
            color: COLORS.inkSoft,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <Trash2 size={14} /> 버렸어요
        </button>
      </div>
    </div>
  );
}

function AddSheet({ onClose, onAdd }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(null);
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [shelfLifeDays, setShelfLifeDays] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);

  const suggestions = useMemo(() => {
    if (!name.trim()) return [];
    const q = name.trim();
    return DEFAULT_DB.filter((d) => d.name.includes(q)).slice(0, 5);
  }, [name]);

  const applySuggestion = (s) => {
    setName(s.name);
    setCategory(s.category);
    setShelfLifeDays(String(s.days));
    setShowSuggestions(false);
  };

  const canSave = name.trim().length > 0 && category && Number(shelfLifeDays) > 0 && purchaseDate;

  const handleSave = () => {
    if (!canSave) return;
    onAdd({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim(),
      category,
      purchaseDate,
      shelfLifeDays: Number(shelfLifeDays),
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        zIndex: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          background: COLORS.surface,
          borderRadius: "22px 22px 0 0",
          padding: "18px 18px 22px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          maxHeight: "88%",
          overflowY: "auto",
        }}
      >
        <div style={{ width: 36, height: 5, borderRadius: 999, background: "#D1D1D6", margin: "0 auto 6px" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: COLORS.ink }}>품목 추가</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
            <X size={20} color={COLORS.inkSoft} />
          </button>
        </div>

        <div style={{ position: "relative" }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: COLORS.inkSoft, marginBottom: 6, display: "block" }}>품목명</label>
          <div style={{ position: "relative" }}>
            <Search size={15} color={COLORS.inkFaint} style={{ position: "absolute", left: 12, top: 12 }} />
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="예: 삼겹살, 우유, 냉동만두"
              style={{
                width: "100%",
                padding: "10px 12px 10px 34px",
                borderRadius: 12,
                border: `1px solid ${COLORS.border}`,
                fontSize: 14,
                color: COLORS.ink,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
          {showSuggestions && suggestions.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {suggestions.map((s) => (
                <button
                  key={s.name}
                  onClick={() => applySuggestion(s)}
                  style={{
                    border: `1px solid ${COLORS.border}`,
                    background: COLORS.bg,
                    borderRadius: 999,
                    padding: "5px 11px",
                    fontSize: 12.5,
                    color: COLORS.inkSoft,
                    cursor: "pointer",
                  }}
                >
                  {getEmoji(s.name, s.category)} {s.name} · {CATEGORY_META[s.category].label} {s.days}일
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: COLORS.inkSoft, marginBottom: 6, display: "block" }}>보관 구역</label>
          <div style={{ display: "flex", gap: 8 }}>
            {Object.entries(CATEGORY_META).map(([key, meta]) => {
              const Icon = meta.icon;
              const active = category === key;
              return (
                <button
                  key={key}
                  onClick={() => setCategory(key)}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 5,
                    padding: "10px 0",
                    borderRadius: 12,
                    border: `1.5px solid ${active ? meta.color : COLORS.border}`,
                    background: active ? meta.soft : COLORS.surface,
                    cursor: "pointer",
                  }}
                >
                  <Icon size={17} color={active ? meta.color : COLORS.inkFaint} />
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: active ? meta.color : COLORS.inkSoft }}>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: COLORS.inkSoft, marginBottom: 6, display: "block" }}>구매일</label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 10px",
                borderRadius: 12,
                border: `1px solid ${COLORS.border}`,
                fontSize: 13.5,
                color: COLORS.ink,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: COLORS.inkSoft, marginBottom: 6, display: "block" }}>보관기한(일)</label>
            <input
              type="number"
              min="1"
              value={shelfLifeDays}
              onChange={(e) => setShelfLifeDays(e.target.value)}
              placeholder="예: 7"
              style={{
                width: "100%",
                padding: "10px 10px",
                borderRadius: 12,
                border: `1px solid ${COLORS.border}`,
                fontSize: 13.5,
                color: COLORS.ink,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={!canSave}
          style={{
            marginTop: 4,
            padding: "13px 0",
            borderRadius: 14,
            border: "none",
            background: canSave ? COLORS.primary : COLORS.border,
            color: canSave ? "#fff" : COLORS.inkFaint,
            fontSize: 15,
            fontWeight: 700,
            cursor: canSave ? "pointer" : "not-allowed",
          }}
        >
          냉장고에 추가하기
        </button>
      </div>
    </div>
  );
}

function normalize(s) {
  return s.trim().toLowerCase().replace(/\s+/g, "");
}

function namesMatch(a, b) {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  return na.includes(nb) || nb.includes(na);
}

// AI 응답에서 JSON 배열만 안전하게 뽑아낸다. 코드펜스, 앞뒤 설명 문장,
// trailing comma 등 흔한 변형을 순서대로 시도해서 최대한 파싱에 성공시킨다.
function extractJsonArray(rawText) {
  const stripped = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();

  const attempts = [stripped];

  const start = stripped.indexOf("[");
  const end = stripped.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    attempts.push(stripped.slice(start, end + 1));
  }

  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate);
    } catch (e) {
      // trailing comma 등을 제거하고 한 번 더 시도
      try {
        const fixed = candidate.replace(/,(\s*[\]}])/g, "$1");
        return JSON.parse(fixed);
      } catch (e2) {
        continue;
      }
    }
  }

  const err = new Error("JSON_PARSE_FAILED");
  err.rawText = rawText;
  throw err;
}

// AI 호출이 실패했을 때 쓰는 대체 로직: 텍스트에서 기본 품목 사전과
// 일치하는 단어를 직접 찾아 최소한의 품목 인식을 제공한다 (네트워크 불필요).
// 1~2글자 품목명("무", "파", "배" 등)은 "무안", "택배"처럼 다른 단어 안에
// 우연히 포함되기 쉬우므로, 앞뒤가 한글로 이어지지 않는 경우에만 매칭한다.
function localFallbackParse(text) {
  const found = [];
  const seen = new Set();
  DEFAULT_DB.forEach((entry) => {
    if (seen.has(entry.name)) return;
    let isMatch = false;
    if (entry.name.length <= 1) {
      const boundaryRegex = new RegExp(`(^|[^가-힣])${entry.name}(?![가-힣])`);
      isMatch = boundaryRegex.test(text);
    } else {
      isMatch = text.includes(entry.name);
    }
    if (isMatch) {
      seen.add(entry.name);
      found.push({ name: entry.name, category: entry.category, days: entry.days });
    }
  });
  // 더 구체적인 품목명(예: "새송이버섯")이 이미 잡혔다면, 그 안에 포함된
  // 더 짧고 일반적인 품목명(예: "버섯")은 중복이므로 제외한다.
  return found.filter(
    (item) => !found.some((other) => other.name !== item.name && other.name.includes(item.name))
  );
}

// Claude API 연결이 실패했을 때 쓰는 최후의 대체 수단: 브라우저에서 직접
// 동작하는 OCR 라이브러리(Tesseract.js, npm 패키지)로 이미지에서 텍스트를 추출한다.
async function runLocalOcr(imageDataUrl, onProgress) {
  const worker = await createWorker("kor+eng", 1, {
    logger: (m) => {
      if (onProgress && m && m.status) onProgress(m);
    },
  });
  try {
    const {
      data: { text },
    } = await worker.recognize(imageDataUrl);
    return text || "";
  } finally {
    await worker.terminate();
  }
}

function ScanSheet({ items, onClose, onDiscard, onQuickAdd }) {
  // stage: 'capture' | 'loading' | 'done' | 'error'
  const [stage, setStage] = useState("capture");
  const [errorMsg, setErrorMsg] = useState("");
  const [expiredMatches, setExpiredMatches] = useState([]);
  const [okMatches, setOkMatches] = useState([]);
  const [newFound, setNewFound] = useState([]);
  const [addedNames, setAddedNames] = useState([]);
  const [debugRaw, setDebugRaw] = useState("");
  const fileInputRef = useRef(null);

  const runScan = async (base64, mediaType) => {
    setStage("loading");
    setErrorMsg("");
    setDebugRaw("");
    try {
      let response;
      try {
        response = await fetch("/api/parse-receipt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-5",
            max_tokens: 1500,
            messages: [
              {
                role: "user",
                content: [
                  { type: "image", source: { type: "base64", media_type: mediaType || "image/jpeg", data: base64 } },
                  {
                    type: "text",
                    text:
                      "이 사진은 냉장고/냉동고/식료품 보관 공간을 찍은 것입니다. 사진 속에서 식별 가능한 음식 재료나 식품 품목명을 한국어로 최대한 나열해줘. 브랜드명 대신 일반적인 식재료명을 써줘 (예: '삼겹살', '우유', '깻잎', '냉동만두'). 응답은 다른 설명 없이 JSON 배열 형식으로만 출력해줘. 예시: [\"우유\",\"계란\",\"상추\"]. 아무 식재료도 식별할 수 없으면 빈 배열 []을 출력해줘.",
                  },
                ],
              },
            ],
          }),
        });
      } catch (networkErr) {
        const err = new Error(`요청 전송에 실패했어요: ${networkErr && networkErr.message}`);
        err.rawText = `[네트워크 단계 실패]\n${(networkErr && networkErr.name) || "Error"}: ${(networkErr && networkErr.message) || networkErr}\n${(networkErr && networkErr.stack) || ""}`;
        throw err;
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonErr) {
        const err = new Error("서버 응답을 해석하지 못했어요.");
        err.rawText = `[응답 해석 실패]\nstatus: ${response.status} ${response.statusText}\n${(jsonErr && jsonErr.message) || jsonErr}`;
        throw err;
      }

      if (!response.ok || data.type === "error") {
        const apiErr = new Error(
          (data.error && data.error.message) || `요청이 실패했어요 (status ${response.status})`
        );
        apiErr.rawText = `[API 오류 응답]\n${JSON.stringify(data, null, 2)}`;
        throw apiErr;
      }

      const textBlock = (data.content || []).find((b) => b.type === "text");
      if (!textBlock) {
        const noTextErr = new Error("AI 응답에서 텍스트를 찾지 못했어요.");
        noTextErr.rawText = `[텍스트 블록 없음]\n${JSON.stringify(data, null, 2)}`;
        throw noTextErr;
      }

      let recognized;
      try {
        recognized = extractJsonArray(textBlock.text);
      } catch (e) {
        e.rawText = e.rawText || textBlock.text;
        e.message = "AI 응답을 목록으로 정리하지 못했어요.";
        throw e;
      }
      if (!Array.isArray(recognized)) {
        const shapeErr = new Error("응답이 목록 형식이 아니에요.");
        shapeErr.rawText = textBlock.text;
        throw shapeErr;
      }

      const matchedIds = new Set();
      const expired = [];
      const ok = [];
      items.forEach((item) => {
        const hit = recognized.some((r) => namesMatch(r, item.name));
        if (hit) {
          matchedIds.add(item.id);
          const daysLeft = daysLeftFrom(item.purchaseDate, item.shelfLifeDays);
          if (daysLeft <= 0) expired.push({ ...item, daysLeft });
          else ok.push({ ...item, daysLeft });
        }
      });

      const unmatched = recognized.filter(
        (r) => r && !items.some((item) => namesMatch(r, item.name))
      );

      setExpiredMatches(expired);
      setOkMatches(ok);
      setNewFound([...new Set(unmatched)]);
      setStage("done");
    } catch (err) {
      setErrorMsg((err && err.message) || "스캔 중 문제가 발생했어요. 다시 시도해주세요.");
      setDebugRaw(
        (err && err.rawText) ||
          `[알 수 없는 오류]\n${(err && err.name) || "Error"}: ${(err && err.message) || err}\n${(err && err.stack) || ""}`
      );
      setStage("error");
    }
  };

  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result).split(",")[1];
      runScan(base64, file.type);
    };
    reader.onerror = () => {
      setErrorMsg("이미지를 읽을 수 없어요. 다시 시도해주세요.");
      setStage("error");
    };
    reader.readAsDataURL(file);
  };

  const quickAdd = (name) => {
    const found = DEFAULT_DB.find((d) => namesMatch(d.name, name));
    onQuickAdd({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      category: found ? found.category : "냉장",
      purchaseDate: todayISO(),
      shelfLifeDays: found ? found.days : 7,
    });
    setAddedNames((prev) => [...prev, name]);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        zIndex: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          background: COLORS.surface,
          borderRadius: "22px 22px 0 0",
          padding: "18px 18px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          maxHeight: "88%",
          overflowY: "auto",
        }}
      >
        <div style={{ width: 36, height: 5, borderRadius: 999, background: "#D1D1D6", margin: "0 auto 6px" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: COLORS.ink }}>냉장고 스캔</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
            <X size={20} color={COLORS.inkSoft} />
          </button>
        </div>

        {stage === "capture" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "18px 6px" }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: COLORS.coldSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ScanLine size={28} color={COLORS.cold} />
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: COLORS.ink }}>냉장고 내부를 촬영해주세요</div>
              <div style={{ fontSize: 12.5, color: COLORS.inkFaint, marginTop: 4, lineHeight: 1.5 }}>
                사진 속 식재료를 인식해서 등록된 품목 중<br />폐기 대상을 자동으로 찾아드려요
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFile}
              style={{ display: "none" }}
            />
            <button
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 22px",
                borderRadius: 14,
                border: "none",
                background: COLORS.primary,
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
                marginTop: 4,
              }}
            >
              <Camera size={17} /> 사진 촬영하기
            </button>
          </div>
        )}

        {stage === "loading" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "40px 6px" }}>
            <Loader2 size={30} color={COLORS.cold} className="spin" />
            <div style={{ fontSize: 13.5, color: COLORS.inkSoft, fontWeight: 600 }}>사진을 분석하고 있어요...</div>
          </div>
        )}

        {stage === "error" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "30px 6px" }}>
            <AlertTriangle size={26} color={COLORS.expired} />
            <div style={{ fontSize: 13.5, color: COLORS.inkSoft, textAlign: "center" }}>{errorMsg}</div>
            {debugRaw && (
              <div
                style={{
                  width: "100%",
                  maxHeight: 140,
                  overflowY: "auto",
                  background: COLORS.bg,
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontSize: 11.5,
                  color: COLORS.inkFaint,
                  fontFamily: "monospace",
                  whiteSpace: "pre-wrap",
                  boxSizing: "border-box",
                }}
              >
                {debugRaw}
              </div>
            )}
            <button
              onClick={() => setStage("capture")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "9px 16px",
                borderRadius: 12,
                border: `1px solid ${COLORS.border}`,
                background: COLORS.surface,
                color: COLORS.ink,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <RefreshCw size={14} /> 다시 시도
            </button>
          </div>
        )}

        {stage === "done" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {expiredMatches.length === 0 && (
              <div
                style={{
                  background: COLORS.freshSoft,
                  borderRadius: 14,
                  padding: "14px",
                  textAlign: "center",
                  color: COLORS.fresh,
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                폐기 대상이 없어요 👍
              </div>
            )}

            {expiredMatches.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.expired }}>
                  폐기 대상 {expiredMatches.length}개
                </div>
                {expiredMatches.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: COLORS.expiredSoft,
                      borderRadius: 12,
                      padding: "10px 12px",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>
                        <span role="img" aria-label={item.category} style={{ marginRight: 5 }}>{getEmoji(item.name, item.category)}</span>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: COLORS.expired, fontWeight: 600 }}>
                        {item.daysLeft === 0 ? "오늘까지" : `${Math.abs(item.daysLeft)}일 초과`}
                      </div>
                    </div>
                    <button
                      onClick={() => onDiscard(item.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "7px 12px",
                        borderRadius: 10,
                        border: "none",
                        background: COLORS.expired,
                        color: "#fff",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={12} /> 버리기
                    </button>
                  </div>
                ))}
              </div>
            )}

            {okMatches.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.inkFaint }}>
                  정상 보관 중 {okMatches.length}개
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {okMatches.map((item) => (
                    <span
                      key={item.id}
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: COLORS.fresh,
                        background: COLORS.freshSoft,
                        borderRadius: 999,
                        padding: "5px 10px",
                      }}
                    >
                      {getEmoji(item.name, item.category)} {item.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {newFound.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.inkFaint }}>
                  목록에 없는 품목이 사진에서 발견됐어요
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {newFound.map((name) => {
                    const added = addedNames.includes(name);
                    return (
                      <button
                        key={name}
                        onClick={() => !added && quickAdd(name)}
                        disabled={added}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 12,
                          fontWeight: 600,
                          color: added ? COLORS.inkFaint : COLORS.cold,
                          background: added ? "#F1F3F1" : COLORS.coldSoft,
                          border: "none",
                          borderRadius: 999,
                          padding: "6px 11px",
                          cursor: added ? "default" : "pointer",
                        }}
                      >
                        {added ? <Check size={12} /> : <Plus size={12} />} {name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              onClick={() => setStage("capture")}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "11px 0",
                borderRadius: 12,
                border: `1px solid ${COLORS.border}`,
                background: COLORS.surface,
                color: COLORS.inkSoft,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Camera size={14} /> 다시 스캔하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AddChooserSheet({ onClose, onPickManual, onPickReceipt }) {
  const options = [
    {
      icon: Edit3,
      title: "직접 입력",
      desc: "품목명과 보관기한을 손으로 입력해요",
      onClick: onPickManual,
    },
    {
      icon: Receipt,
      title: "영수증 붙여넣기",
      desc: "문자·카톡으로 받은 모바일 영수증 텍스트를 붙여넣으면 자동으로 정리해요",
      onClick: onPickReceipt,
    },
  ];
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        zIndex: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          background: COLORS.surface,
          borderRadius: "22px 22px 0 0",
          padding: "18px 18px 26px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ width: 36, height: 5, borderRadius: 999, background: "#D1D1D6", margin: "0 auto 6px" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: COLORS.ink }}>품목 추가 방법</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
            <X size={20} color={COLORS.inkSoft} />
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.title}
                onClick={opt.onClick}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "14px",
                  borderRadius: 14,
                  border: `1px solid ${COLORS.border}`,
                  background: COLORS.bg,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: COLORS.coldSoft,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} color={COLORS.cold} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: COLORS.ink }}>{opt.title}</div>
                  <div style={{ fontSize: 12, color: COLORS.inkFaint, marginTop: 2, lineHeight: 1.4 }}>{opt.desc}</div>
                </div>
                <ChevronRight size={17} color={COLORS.inkFaint} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ReceiptPasteSheet({ onClose, onAddMany }) {
  // stage: 'input' | 'loading' | 'review' | 'error'
  const [stage, setStage] = useState("input");
  const [mode, setMode] = useState("text"); // 'text' | 'image'
  const [receiptText, setReceiptText] = useState("");
  const [imageData, setImageData] = useState(null); // { base64, mediaType, previewUrl }
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [parsedItems, setParsedItems] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [debugRaw, setDebugRaw] = useState("");
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [ocrUsed, setOcrUsed] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("영수증을 분석하고 있어요...");
  const receiptFileInputRef = useRef(null);

  const handleReceiptImage = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const base64 = dataUrl.split(",")[1];
      setImageData({ base64, mediaType: file.type || "image/jpeg", previewUrl: dataUrl });
    };
    reader.readAsDataURL(file);
  };

  const runParse = async () => {
    if (mode === "text" && !receiptText.trim()) return;
    if (mode === "image" && !imageData) return;
    setStage("loading");
    setLoadingLabel(mode === "image" ? "사진을 분석하고 있어요..." : "영수증을 분석하고 있어요...");
    setErrorMsg("");
    setDebugRaw("");
    setFallbackUsed(false);
    setOcrUsed(false);
    const detectedDate = mode === "text" ? extractPurchaseDate(receiptText) : null;
    try {
      const extractionRules = `여기서 식료품/음식 관련 품목만 추출해줘. 규칙:
- 품목명은 브랜드명·용량·묶음 표기를 빼고 일반적인 식재료명으로 간결하게 정리 (예: "서울우유 1L" → "우유", "무안 깐쪽파(봉)" → "쪽파")
- 상품코드(숫자로만 된 바코드 줄)나 "할인지원", "면세물품", "부가세", "합계" 같은 줄은 품목이 아니므로 반드시 제외
- 각 품목마다 냉장/냉동/실온 중 가장 적절한 보관 카테고리를 판단
- 각 품목마다 일반적인 보관 가능 일수(정수, 구매일 포함)를 추정
- 생활용품, 공산품, 서비스, 배달비 등 식료품이 아닌 항목은 제외
- 매우 중요: 응답은 오직 JSON 배열 하나만 출력. 설명 문장, 코드펜스, 그 어떤 다른 텍스트도 앞뒤에 붙이지 마.
- 형식 예시: [{"name":"우유","category":"냉장","days":7}]
- 식료품을 하나도 찾을 수 없으면 정확히 [] 만 출력`;

      const messageContent =
        mode === "image"
          ? [
              { type: "image", source: { type: "base64", media_type: imageData.mediaType, data: imageData.base64 } },
              {
                type: "text",
                text: `이 사진은 마트·편의점 등에서 받은 영수증을 촬영하거나 캡처한 이미지야. 사진 속 영수증 내용을 읽고,\n\n${extractionRules}`,
              },
            ]
          : `다음은 모바일 영수증 또는 구매내역 텍스트야. 마트 POS 영수증처럼 상품코드, 수량, 단가, 할인 차감 줄이 섞여 있을 수 있어.

"""
${receiptText}
"""

${extractionRules}`;

      let response;
      try {
        response = await fetch("/api/parse-receipt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-5",
            max_tokens: 1500,
            messages: [
              {
                role: "user",
                content: messageContent,
              },
            ],
          }),
        });
      } catch (networkErr) {
        const err = new Error(`요청 전송에 실패했어요: ${networkErr && networkErr.message}`);
        err.rawText = `[네트워크 단계 실패]\n${(networkErr && networkErr.name) || "Error"}: ${(networkErr && networkErr.message) || networkErr}\n${(networkErr && networkErr.stack) || ""}`;
        throw err;
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonErr) {
        const err = new Error("서버 응답을 해석하지 못했어요.");
        err.rawText = `[응답 해석 실패]\nstatus: ${response.status} ${response.statusText}\n${(jsonErr && jsonErr.message) || jsonErr}`;
        throw err;
      }

      if (!response.ok || data.type === "error") {
        const apiErr = new Error(
          (data.error && data.error.message) || `요청이 실패했어요 (status ${response.status})`
        );
        apiErr.rawText = `[API 오류 응답]\n${JSON.stringify(data, null, 2)}`;
        throw apiErr;
      }

      const textBlock = (data.content || []).find((b) => b.type === "text");
      if (!textBlock) {
        const noTextErr = new Error("AI 응답에서 텍스트를 찾지 못했어요.");
        noTextErr.rawText = `[텍스트 블록 없음]\n${JSON.stringify(data, null, 2)}`;
        throw noTextErr;
      }

      let parsed;
      try {
        parsed = extractJsonArray(textBlock.text);
      } catch (e) {
        e.rawText = e.rawText || textBlock.text;
        e.message = "AI 응답을 목록으로 정리하지 못했어요.";
        throw e;
      }

      if (!Array.isArray(parsed)) {
        const shapeErr = new Error("응답이 목록 형식이 아니에요.");
        shapeErr.rawText = textBlock.text;
        throw shapeErr;
      }

      const withDefaults = parsed.map((p, idx) => {
        const dbMatch = DEFAULT_DB.find((d) => namesMatch(d.name, p.name));
        return {
          tempId: `parsed-${idx}-${Date.now()}`,
          name: p.name,
          category: dbMatch ? dbMatch.category : ["냉장", "냉동", "실온"].includes(p.category) ? p.category : "냉장",
          days: dbMatch ? dbMatch.days : Number(p.days) > 0 ? Number(p.days) : 7,
          checked: true,
        };
      });

      if (withDefaults.length === 0) {
        setErrorMsg("영수증에서 식료품을 찾지 못했어요. 텍스트를 확인하고 다시 시도해주세요.");
        setStage("error");
        return;
      }

      if (detectedDate) setPurchaseDate(detectedDate);
      setParsedItems(withDefaults);
      setStage("review");
    } catch (err) {
      if (mode === "text") {
        const fallbackMatches = localFallbackParse(receiptText);
        if (fallbackMatches.length > 0) {
          const fallbackItems = fallbackMatches.map((p, idx) => ({
            tempId: `fallback-${idx}-${Date.now()}`,
            name: p.name,
            category: p.category,
            days: p.days,
            checked: true,
          }));
          if (detectedDate) setPurchaseDate(detectedDate);
          setParsedItems(fallbackItems);
          setFallbackUsed(true);
          setStage("review");
          return;
        }
      }

      if (mode === "image" && imageData) {
        try {
          setLoadingLabel("AI 연결 실패 - 로컬 OCR로 텍스트를 읽는 중이에요 (처음엔 다소 걸릴 수 있어요)...");
          setStage("loading");
          const ocrText = await runLocalOcr(imageData.previewUrl);
          const ocrMatches = localFallbackParse(ocrText);
          if (ocrMatches.length > 0) {
            const ocrItems = ocrMatches.map((p, idx) => ({
              tempId: `ocr-${idx}-${Date.now()}`,
              name: p.name,
              category: p.category,
              days: p.days,
              checked: true,
            }));
            const ocrDate = extractPurchaseDate(ocrText);
            if (ocrDate) setPurchaseDate(ocrDate);
            setParsedItems(ocrItems);
            setFallbackUsed(true);
            setOcrUsed(true);
            setStage("review");
            return;
          }
          const noItemErr = new Error(
            "AI 연결도, 로컬 OCR로도 식료품을 찾지 못했어요. 텍스트 붙여넣기로 시도해주세요."
          );
          noItemErr.rawText = `[OCR 추출 원문]\n${ocrText || "(텍스트를 전혀 읽지 못함)"}`;
          throw noItemErr;
        } catch (ocrErr) {
          setErrorMsg((ocrErr && ocrErr.message) || "AI 연결과 로컬 OCR 모두 실패했어요.");
          setDebugRaw(
            (ocrErr && ocrErr.rawText) ||
              `[OCR 폴백도 실패]\n${(ocrErr && ocrErr.name) || "Error"}: ${(ocrErr && ocrErr.message) || ocrErr}\n${(ocrErr && ocrErr.stack) || ""}`
          );
          setStage("error");
          return;
        }
      }

      setErrorMsg((err && err.message) || "영수증 분석 중 문제가 발생했어요. 다시 시도해주세요.");
      setDebugRaw(
        (err && err.rawText) ||
          `[알 수 없는 오류]\n${(err && err.name) || "Error"}: ${(err && err.message) || err}\n${(err && err.stack) || ""}`
      );
      setStage("error");
    }
  };

  const toggleCheck = (tempId) => {
    setParsedItems((prev) => prev.map((p) => (p.tempId === tempId ? { ...p, checked: !p.checked } : p)));
  };

  const cycleCategory = (tempId) => {
    const order = ["냉장", "냉동", "실온"];
    setParsedItems((prev) =>
      prev.map((p) => {
        if (p.tempId !== tempId) return p;
        const next = order[(order.indexOf(p.category) + 1) % order.length];
        return { ...p, category: next };
      })
    );
  };

  const adjustDays = (tempId, delta) => {
    setParsedItems((prev) =>
      prev.map((p) => (p.tempId === tempId ? { ...p, days: Math.max(1, p.days + delta) } : p))
    );
  };

  const checkedCount = parsedItems.filter((p) => p.checked).length;

  const handleConfirm = () => {
    const toAdd = parsedItems
      .filter((p) => p.checked)
      .map((p) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: p.name,
        category: p.category,
        purchaseDate,
        shelfLifeDays: p.days,
      }));
    onAddMany(toAdd);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        zIndex: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          background: COLORS.surface,
          borderRadius: "22px 22px 0 0",
          padding: "18px 18px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          maxHeight: "88%",
          overflowY: "auto",
        }}
      >
        <div style={{ width: 36, height: 5, borderRadius: 999, background: "#D1D1D6", margin: "0 auto 6px" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: COLORS.ink }}>영수증 붙여넣기</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
            <X size={20} color={COLORS.inkSoft} />
          </button>
        </div>

        {stage === "input" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", gap: 6, background: COLORS.bg, borderRadius: 12, padding: 4 }}>
              {[
                { key: "text", label: "텍스트 붙여넣기" },
                { key: "image", label: "영수증 사진" },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setMode(t.key)}
                  style={{
                    flex: 1,
                    padding: "9px 0",
                    borderRadius: 9,
                    border: "none",
                    background: mode === t.key ? COLORS.surface : "transparent",
                    color: mode === t.key ? COLORS.ink : COLORS.inkFaint,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: mode === t.key ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {mode === "text" ? (
              <>
                <div style={{ fontSize: 12.5, color: COLORS.inkFaint, lineHeight: 1.5 }}>
                  문자·카카오톡·이메일로 받은 모바일 영수증 내용을 복사해서 아래에 붙여넣어주세요.
                </div>
                <textarea
                  value={receiptText}
                  onChange={(e) => setReceiptText(e.target.value)}
                  placeholder={"예)\n[이마트몰] 주문내역\n서울우유 1L 1개 2,980원\n계란 30구 1판 7,900원\n깻잎 1봉 2,500원..."}
                  rows={7}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: 12,
                    border: `1px solid ${COLORS.border}`,
                    fontSize: 13.5,
                    color: COLORS.ink,
                    outline: "none",
                    boxSizing: "border-box",
                    resize: "vertical",
                    fontFamily: "inherit",
                    lineHeight: 1.5,
                  }}
                />
              </>
            ) : (
              <>
                <div style={{ fontSize: 12.5, color: COLORS.inkFaint, lineHeight: 1.5 }}>
                  종이 영수증을 촬영하거나, 모바일 영수증을 캡처한 이미지를 선택해주세요.
                </div>
                <input
                  ref={receiptFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptImage}
                  style={{ display: "none" }}
                />
                {imageData ? (
                  <div style={{ position: "relative" }}>
                    <img
                      src={imageData.previewUrl}
                      alt="영수증 미리보기"
                      style={{ width: "100%", maxHeight: 220, objectFit: "contain", borderRadius: 12, border: `1px solid ${COLORS.border}`, background: COLORS.bg }}
                    />
                    <button
                      onClick={() => receiptFileInputRef.current && receiptFileInputRef.current.click()}
                      style={{
                        marginTop: 8,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        width: "100%",
                        padding: "9px 0",
                        borderRadius: 10,
                        border: `1px solid ${COLORS.border}`,
                        background: COLORS.surface,
                        color: COLORS.inkSoft,
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <RefreshCw size={12} /> 다른 사진 선택
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => receiptFileInputRef.current && receiptFileInputRef.current.click()}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                      padding: "30px 0",
                      borderRadius: 14,
                      border: `1.5px dashed ${COLORS.border}`,
                      background: COLORS.bg,
                      color: COLORS.inkSoft,
                      cursor: "pointer",
                    }}
                  >
                    <Camera size={22} color={COLORS.cold} />
                    <span style={{ fontSize: 13, fontWeight: 700 }}>영수증 사진 선택하기</span>
                  </button>
                )}
              </>
            )}

            <button
              onClick={runParse}
              disabled={mode === "text" ? !receiptText.trim() : !imageData}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "13px 0",
                borderRadius: 14,
                border: "none",
                background: (mode === "text" ? receiptText.trim() : imageData) ? COLORS.primary : COLORS.border,
                color: (mode === "text" ? receiptText.trim() : imageData) ? "#fff" : COLORS.inkFaint,
                fontSize: 15,
                fontWeight: 700,
                cursor: (mode === "text" ? receiptText.trim() : imageData) ? "pointer" : "not-allowed",
              }}
            >
              <ClipboardList size={16} /> 영수증 분석하기
            </button>
          </div>
        )}

        {stage === "loading" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "40px 6px" }}>
            <Loader2 size={30} color={COLORS.cold} className="spin" />
            <div style={{ fontSize: 13.5, color: COLORS.inkSoft, fontWeight: 600, textAlign: "center" }}>{loadingLabel}</div>
          </div>
        )}

        {stage === "error" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "30px 6px" }}>
            <AlertTriangle size={26} color={COLORS.expired} />
            <div style={{ fontSize: 13.5, color: COLORS.inkSoft, textAlign: "center" }}>{errorMsg}</div>
            {mode === "image" && (
              <div style={{ fontSize: 12, color: COLORS.inkFaint, textAlign: "center", lineHeight: 1.5 }}>
                AI 인식과 로컬 OCR 둘 다 실패했어요. 상단의 "텍스트 붙여넣기" 탭으로 영수증 내용을 직접
                입력해보세요 — 그 방식은 기본 품목 사전만으로도 인식이 가능해요.
              </div>
            )}
            {debugRaw && (
              <div
                style={{
                  width: "100%",
                  maxHeight: 140,
                  overflowY: "auto",
                  background: COLORS.bg,
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontSize: 11.5,
                  color: COLORS.inkFaint,
                  fontFamily: "monospace",
                  whiteSpace: "pre-wrap",
                  boxSizing: "border-box",
                }}
              >
                {debugRaw}
              </div>
            )}
            <button
              onClick={() => setStage("input")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "9px 16px",
                borderRadius: 12,
                border: `1px solid ${COLORS.border}`,
                background: COLORS.surface,
                color: COLORS.ink,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <RefreshCw size={14} /> 다시 시도
            </button>
          </div>
        )}

        {stage === "review" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {fallbackUsed && (
              <div
                style={{
                  background: COLORS.soonSoft,
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 12,
                  color: COLORS.soon,
                  lineHeight: 1.5,
                  fontWeight: 600,
                }}
              >
                {ocrUsed
                  ? "AI 서버 연결에 문제가 있어 브라우저 로컬 OCR로 사진 속 글자를 읽고, 기본 품목 사전으로 매칭했어요. 오탈자로 놓친 품목이 있을 수 있으니 꼭 확인해주세요."
                  : "AI 서버 연결에 문제가 있어 기본 품목 사전을 기준으로 자동 인식했어요. 목록에 없는 품목은 아래에서 직접 입력해주세요."}
              </div>
            )}
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: COLORS.inkSoft, marginBottom: 6, display: "block" }}>
                구매일 (전체 품목에 공통 적용)
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 10px",
                  borderRadius: 12,
                  border: `1px solid ${COLORS.border}`,
                  fontSize: 13.5,
                  color: COLORS.ink,
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.inkFaint }}>
              {parsedItems.length}개 품목 인식됨 · 추가할 항목을 선택하세요
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {parsedItems.map((p) => {
                const meta = CATEGORY_META[p.category];
                const Icon = meta.icon;
                return (
                  <div
                    key={p.tempId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: `1px solid ${COLORS.border}`,
                      background: p.checked ? COLORS.surface : "#FAFAF9",
                      opacity: p.checked ? 1 : 0.55,
                    }}
                  >
                    <button
                      onClick={() => toggleCheck(p.tempId)}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 7,
                        border: `1.5px solid ${p.checked ? COLORS.cold : COLORS.border}`,
                        background: p.checked ? COLORS.cold : "transparent",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      {p.checked && <Check size={13} color="#fff" />}
                    </button>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        <span role="img" aria-label={p.category} style={{ marginRight: 5 }}>{getEmoji(p.name, p.category)}</span>
                        {p.name}
                      </div>
                      <button
                        onClick={() => cycleCategory(p.tempId)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          marginTop: 3,
                          border: "none",
                          background: meta.soft,
                          color: meta.color,
                          borderRadius: 999,
                          padding: "2px 8px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        <Icon size={11} /> {meta.label}
                      </button>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                      <button
                        onClick={() => adjustDays(p.tempId, -1)}
                        style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${COLORS.border}`, background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                      >
                        <Minus size={11} color={COLORS.inkSoft} />
                      </button>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.ink, minWidth: 34, textAlign: "center" }}>
                        {p.days}일
                      </span>
                      <button
                        onClick={() => adjustDays(p.tempId, 1)}
                        style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${COLORS.border}`, background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                      >
                        <Plus size={11} color={COLORS.inkSoft} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleConfirm}
              disabled={checkedCount === 0}
              style={{
                padding: "13px 0",
                borderRadius: 14,
                border: "none",
                background: checkedCount > 0 ? COLORS.primary : COLORS.border,
                color: checkedCount > 0 ? "#fff" : COLORS.inkFaint,
                fontSize: 15,
                fontWeight: 700,
                cursor: checkedCount > 0 ? "pointer" : "not-allowed",
              }}
            >
              선택한 {checkedCount}개 품목 추가하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FridgeKeeperApp() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("전체");
  const [showAdd, setShowAdd] = useState(false);
  const [showScan, setShowScan] = useState(false);
  const [showChooser, setShowChooser] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = localStorage.getItem("fridge-items");
        if (raw) {
          setItems(JSON.parse(raw));
        } else {
          setItems(DEMO_ITEMS);
          localStorage.setItem("fridge-items", JSON.stringify(DEMO_ITEMS));
        }
      } catch (e) {
        console.error("데이터 로드 실패", e);
        setItems(DEMO_ITEMS);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const persist = async (next) => {
    setItems(next);
    try {
      localStorage.setItem("fridge-items", JSON.stringify(next));
    } catch (e) {
      console.error("저장 실패", e);
    }
  };

  const addItem = (item) => {
    persist([item, ...items]);
    setShowAdd(false);
  };

  const addMany = (newItems) => {
    persist([...newItems, ...items]);
    setShowReceipt(false);
  };

  const removeItem = (id) => {
    persist(items.filter((i) => i.id !== id));
  };

  const withStatus = useMemo(
    () =>
      items.map((i) => ({
        ...i,
        daysLeft: daysLeftFrom(i.purchaseDate, i.shelfLifeDays),
      })),
    [items]
  );

  const urgentCount = withStatus.filter((i) => i.daysLeft <= 0).length;

  const filtered = filter === "전체" ? withStatus : withStatus.filter((i) => i.category === filter);
  const sorted = [...filtered].sort((a, b) => a.daysLeft - b.daysLeft);

  const grouped =
    filter === "전체"
      ? ["냉장", "냉동", "실온"]
          .map((cat) => ({ cat, list: sorted.filter((i) => i.category === cat) }))
          .filter((g) => g.list.length > 0)
      : [{ cat: filter, list: sorted }];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: COLORS.bg,
        display: "flex",
        justifyContent: "center",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Apple SD Gothic Neo', sans-serif",
      }}
    >
      <style>{`
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0.6; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>

      <div
        style={{
          width: "100%",
          maxWidth: 440,
          minHeight: "100vh",
          background: COLORS.bg,
          position: "relative",
          boxShadow: "0 0 40px rgba(0,0,0,0.06)",
        }}
      >
        {/* 헤더 (iOS 내비게이션 바 스타일) */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            background: "rgba(242,242,247,0.85)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderBottom: `0.5px solid ${COLORS.border}`,
          }}
        >
          <div style={{ padding: "8px 16px 12px", display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <FridgeLogo />
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, color: COLORS.ink, letterSpacing: "-0.4px" }}>냉장고지기</div>
                <div style={{ fontSize: 12.5, color: COLORS.inkFaint, marginTop: -2 }}>보관기한을 대신 챙겨드려요</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, paddingBottom: 2 }}>
              <button
                onClick={() => setShowScan(true)}
                aria-label="냉장고 스캔"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  border: "none",
                  background: COLORS.primarySoft,
                  color: COLORS.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Camera size={16} />
              </button>
              <button
                onClick={() => setShowChooser(true)}
                aria-label="품목 추가"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  border: "none",
                  background: COLORS.primary,
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Plus size={18} />
              </button>
            </div>
          </div>

          {/* 필터 세그먼트 컨트롤 (iOS 스타일) */}
          <div style={{ padding: "0 16px 10px" }}>
            <div style={{ display: "flex", gap: 2, background: "#E5E5EA", borderRadius: 9, padding: 2 }}>
              {["전체", "냉장", "냉동", "실온"].map((f) => {
                const active = filter === f;
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    style={{
                      flex: 1,
                      padding: "6px 0",
                      borderRadius: 7,
                      border: "none",
                      background: active ? COLORS.surface : "transparent",
                      color: active ? COLORS.ink : COLORS.inkSoft,
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 500,
                      cursor: "pointer",
                      boxShadow: active ? "0 1px 2.5px rgba(0,0,0,0.15)" : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 긴급 알림 배너 */}
        {urgentCount > 0 && (
          <div
            style={{
              margin: "14px 16px 0",
              background: COLORS.expiredSoft,
              borderRadius: 12,
              padding: "11px 14px",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <AlertTriangle size={16} color={COLORS.expired} />
            <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.expired }}>
              오늘 폐기 대상 {urgentCount}개가 있어요
            </span>
          </div>
        )}

        {/* 리스트 */}
        <div style={{ padding: "16px 16px 40px", display: "flex", flexDirection: "column", gap: 22 }}>
          {loaded && items.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "60px 20px",
                color: COLORS.inkFaint,
              }}
            >
              <div style={{ fontSize: 34, marginBottom: 10 }}>🧊</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.inkSoft }}>냉장고가 비어있어요</div>
              <div style={{ fontSize: 12.5, marginTop: 4 }}>우측 상단 + 버튼으로 첫 품목을 추가해보세요</div>
            </div>
          )}

          {grouped.map(({ cat, list }) => (
            <div key={cat} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filter === "전체" && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: COLORS.inkSoft, textTransform: "uppercase", letterSpacing: "0.3px", padding: "0 4px" }}>
                  {CATEGORY_META[cat].label} · {list.length}개
                </div>
              )}
              {list.map((item) => (
                <ItemCard key={item.id} item={item} onConsume={removeItem} onDiscard={removeItem} />
              ))}
            </div>
          ))}
        </div>

        {showChooser && (
          <AddChooserSheet
            onClose={() => setShowChooser(false)}
            onPickManual={() => {
              setShowChooser(false);
              setShowAdd(true);
            }}
            onPickReceipt={() => {
              setShowChooser(false);
              setShowReceipt(true);
            }}
          />
        )}
        {showAdd && <AddSheet onClose={() => setShowAdd(false)} onAdd={addItem} />}
        {showReceipt && <ReceiptPasteSheet onClose={() => setShowReceipt(false)} onAddMany={addMany} />}
        {showScan && (
          <ScanSheet
            items={items}
            onClose={() => setShowScan(false)}
            onDiscard={removeItem}
            onQuickAdd={addItem}
          />
        )}
      </div>
    </div>
  );
}
