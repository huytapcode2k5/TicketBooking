import { imgUrl } from '../../utils/format.js';

/*
 * Poster minh họa vẽ bằng SVG. Mỗi sự kiện có hình, màu nền trang (bg) và màu chữ (ink) riêng.
 * Có ảnh thật trong posterUrl thì dùng ảnh thật; chưa có ảnh lẫn hình vẽ thì dùng poster chữ.
 */
const Star = ({ x, y, r = 1.6, f = '#fff' }) => <circle cx={x} cy={y} r={r} fill={f} />;

const ART = [
  {
    id: 'north',
    match: /phương bắc/i,
    bg: '#0B5563',
    ink: '#FFFFFF',
    title: ['Hành trình', 'về phương', 'Bắc'],
    pos: 'top',
    blurb: 'Một nhóm bạn trẻ băng qua dãy núi tuyết để tìm lại ngôi làng đã mất.',
    art: (
      <>
        <rect width="300" height="450" fill="#0F6E7C" />
        <circle cx="222" cy="212" r="46" fill="#FFD9A0" />
        <path d="M0 262 78 170l50 58 44-40 128 118v144H0z" fill="#0A4653" />
        <path d="m78 170 26 30-16 6-12-10-14 14-8-8z" fill="#EAF6F4" />
        <path d="M0 330 110 226l62 74 40-34 88 78v106H0z" fill="#07313B" />
        <path d="m110 226 30 36-18 2-14-10-16 14-10-12z" fill="#EAF6F4" />
        <path d="M0 382c70-34 130-24 180-6s86 10 120-8v82H0z" fill="#EAF6F4" />
        <path d="M40 432c60-34 120-30 168-48" stroke="#0F6E7C" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" fill="none" />
        {[[204, 372, '#FF6B3D'], [220, 368, '#07313B'], [234, 362, '#07313B']].map(([x, y, f]) => (
          <g key={x} fill={f}><circle cx={x} cy={y - 14} r="4" /><path d={`M${x - 5} ${y - 9}h10l2 15h-14z`} /></g>
        ))}
      </>
    ),
    ink2: '#FFFFFF',
  },
  {
    id: 'night',
    match: /không ngủ/i,
    bg: '#5B1029',
    ink: '#FFFFFF',
    title: ['Đêm', 'không', 'ngủ'],
    pos: 'bottom',
    blurb: 'Căn nhà cũ giữa thành phố giấu một bí mật đáng sợ.',
    art: (
      <>
        <rect width="300" height="450" fill="#1B0B16" />
        <circle cx="150" cy="150" r="104" fill="#E8D5B0" />
        <circle cx="116" cy="112" r="12" fill="#D6BF92" /><circle cx="188" cy="92" r="7" fill="#D6BF92" />
        <path d="M60 320V196l34-10v-40l30-30 30 30v34l46-14 40 30v124z" fill="#1B0B16" />
        <path d="M84 160V96h9v56z" fill="#1B0B16" />
        <rect x="112" y="158" width="24" height="34" rx="12" fill="#FF4B2B" />
        <path d="M112 175h24M124 158v34" stroke="#1B0B16" strokeWidth="2.5" />
        <rect x="170" y="216" width="18" height="24" fill="#3A1A2E" /><rect x="204" y="216" width="18" height="24" fill="#3A1A2E" />
        <path d="M0 316c60-14 240-14 300 0v134H0z" fill="#120710" />
        <path d="M20 318c4-46-10-60-14-92M20 262l18-26M16 244 2 226" stroke="#120710" strokeWidth="5" fill="none" strokeLinecap="round" />
      </>
    ),
    ink2: '#FF4B2B',
  },
  {
    id: 'sea',
    match: /biển xanh/i,
    bg: '#FF8A5C',
    ink: '#2A0E05',
    title: ['Biển xanh', 'ngày hè'],
    pos: 'top',
    blurb: 'Câu chuyện tình yêu nhẹ nhàng bên bờ biển miền Trung.',
    art: (
      <>
        <rect width="300" height="450" fill="#FFB38A" />
        <circle cx="150" cy="248" r="84" fill="#FFF0C2" />
        <path d="M0 258h300v192H0z" fill="#0E8FA0" />
        <path d="M0 292c25-12 50-12 75 0s50 12 75 0 50-12 75 0 50 12 75 0v158H0z" fill="#0B7685" />
        <path d="M0 336c25-12 50-12 75 0s50 12 75 0 50-12 75 0 50 12 75 0v114H0z" fill="#085C69" />
        <path d="M0 394c80-34 210-26 300 8v48H0z" fill="#FFE0B0" />
        <path d="M150 176v94h-58z" fill="#fff" /><path d="M157 192v78h42z" fill="#FF5E3A" />
        <path d="M88 276h124l-18 24h-88z" fill="#2A0E05" />
        <path d="M214 424V372" stroke="#2A0E05" strokeWidth="4" /><path d="M172 378a42 34 0 0 1 84 0z" fill="#FF5E3A" />
        <path d="M200 378a14 34 0 0 1 28 0z" fill="#fff" />
      </>
    ),
    ink2: '#2A0E05',
  },
  {
    id: 'parallel',
    match: /song song/i,
    bg: '#3A238F',
    ink: '#FFFFFF',
    title: ['Vũ trụ', 'song song'],
    pos: 'bottom',
    blurb: 'Hai thế giới va chạm, một phi hành gia phải chọn cách cứu cả hai.',
    art: (
      <>
        <rect width="300" height="450" fill="#1C1152" />
        {[[30, 40], [80, 90], [260, 60], [230, 24], [274, 170], [22, 190], [150, 26], [40, 300], [268, 290]].map(([x, y]) => <Star key={x + y} x={x} y={y} />)}
        <circle cx="112" cy="170" r="84" fill="#FF7BAC" />
        <circle cx="190" cy="212" r="84" fill="#4DD6E8" />
        <path d="M187.6 128a84 84 0 0 1-73.2 126A84 84 0 0 1 187.6 128z" fill="#FFF3D6" />
        <ellipse cx="112" cy="170" rx="122" ry="20" transform="rotate(-18 112 170)" fill="none" stroke="#FFD23F" strokeWidth="5" strokeDasharray="250 210" strokeDashoffset="-6" />
        <g transform="translate(151 190)" fill="#1C1152"><circle r="11" cy="-14" /><rect x="-10" y="-4" width="20" height="22" rx="6" /><path d="M-9 14h7v14h-7zM2 14h7v14H2z" /><circle r="6" cy="-14" cx="2" fill="#4DD6E8" /></g>
      </>
    ),
    ink2: '#FFFFFF',
  },
  {
    id: 'workshop',
    match: /workshop/i,
    bg: '#C8F24B',
    ink: '#10210A',
    title: ['Xây web', 'full-stack'],
    pos: 'bottom',
    blurb: 'Ba giờ thực hành dựng một web đặt vé từ đầu: React ở giao diện, Node.js ở máy chủ, SQL Server và thanh toán QR.',
    art: (
      <>
        <rect width="300" height="450" fill="#D7F86B" />
        <rect x="34" y="56" width="232" height="190" rx="16" fill="#10210A" />
        <circle cx="54" cy="76" r="5" fill="#FF5E3A" /><circle cx="70" cy="76" r="5" fill="#FFD23F" /><circle cx="86" cy="76" r="5" fill="#D7F86B" />
        <path d="m114 126-36 36 36 36M186 126l36 36-36 36M164 112l-28 100" stroke="#D7F86B" strokeWidth="15" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${22 + i * 38} 316a14 14 0 0 1 28 0v16h-28z`} fill={i === 4 ? '#FF5E3A' : '#8FBF1F'} />)}
      </>
    ),
    ink2: '#10210A',
  },
  {
    id: 'guitar',
    match: /hạ vàng/i,
    bg: '#FFB81C',
    ink: '#2B1600',
    title: ['Hạ', 'vàng'],
    pos: 'top',
    big: true,
    blurb: 'Đêm nhạc mộc với guitar, cajon và những bản tình ca quen thuộc. Hàng cuối là ghế đôi.',
    art: (
      <>
        <rect width="300" height="450" fill="#FFC53D" />
        <g transform="rotate(24 190 290)">
          <path d="M176 20h28v210h-28z" fill="#5A2508" /><path d="M170-4h40v34h-40z" fill="#2B1600" />
          <path d="M190 196c44 0 58 22 54 50-3 20-12 24-12 40 0 18 34 26 34 76 0 56-38 78-76 78s-76-22-76-78c0-50 34-58 34-76 0-16-9-20-12-40-4-28 10-50 54-50z" fill="#D9480F" />
          <circle cx="190" cy="290" r="29" fill="#2B1600" /><circle cx="190" cy="290" r="36" fill="none" stroke="#FFC53D" strokeWidth="3" />
          <rect x="160" y="366" width="60" height="11" rx="4" fill="#2B1600" />
          {[182, 187, 193, 198].map((x) => <path key={x} d={`M${x} 10v360`} stroke="#FFE9B8" strokeWidth="1.3" />)}
        </g>
        <path d="M40 392c-8-26 18-40 40-32-2 24-18 38-40 32zM40 392l-12 22" fill="#2F7D32" stroke="#2F7D32" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    ink2: '#2B1600',
  },
  {
    id: 'laugh',
    match: /cười không nghỉ/i,
    bg: '#CF1F45',
    ink: '#FFFFFF',
    title: ['Cười', 'không', 'nghỉ'],
    pos: 'bottom',
    blurb: '100 phút hài độc thoại về đời sinh viên, công sở và mạng xã hội. Dành cho khán giả từ 16 tuổi.',
    art: (
      <>
        <rect width="300" height="450" fill="#F2385A" />
        <path d="M0 0h300L212 300H88z" fill="#FF6A83" />
        <circle cx="150" cy="142" r="82" fill="#FFD9C9" />
        {[-54, -27, 0, 27, 54].map((d) => <path key={d} d={`M${150 + d} ${142 - Math.sqrt(82 * 82 - d * d)}V${142 + Math.sqrt(82 * 82 - d * d)}M${150 - Math.sqrt(82 * 82 - d * d)} ${142 + d}H${150 + Math.sqrt(82 * 82 - d * d)}`} stroke="#F7B9A6" strokeWidth="2" />)}
        <path d="M108 116q12-16 24 0M168 116q12-16 24 0" stroke="#3B0613" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M98 142h104a52 52 0 0 1-104 0z" fill="#3B0613" /><path d="M106 142h88v11h-88z" fill="#fff" /><path d="M124 184a34 24 0 0 1 52 0 52 52 0 0 1-52 0z" fill="#F2385A" />
        <path d="M82 214h136v20H82z" fill="#3B0613" /><path d="M108 234h84l-14 216h-56z" fill="#3B0613" />
      </>
    ),
    ink2: '#FFFFFF',
  },
  {
    id: 'startup',
    match: /startup day/i,
    bg: '#0A7148',
    ink: '#FFFFFF',
    title: ['Startup', 'Day'],
    pos: 'top',
    blurb: 'Một buổi sáng với các nhà sáng lập, quỹ đầu tư và phần gọi vốn trực tiếp trên sân khấu.',
    art: (
      <>
        <rect width="300" height="450" fill="#12A56B" />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 60} y={400 - i * 46} width="60" height={50 + i * 46} fill={i % 2 ? '#0A7148' : '#085A39'} />)}
        <g transform="translate(196 196) rotate(42)">
          <path d="M0-84c30 24 34 66 26 104h-52C-34-18-30-60 0-84z" fill="#fff" /><circle cy="-26" r="13" fill="#12A56B" /><circle cy="-26" r="7" fill="#063" />
          <path d="M-26 0-46 34l22-8zM26 0l20 34-22-8z" fill="#FF5E3A" /><path d="M-14 22h28L0 74z" fill="#FFE14D" />
        </g>
        <g fill="#FFE14D"><circle cx="30" cy="386" r="7" /><path d="M20 396h20v26H20z" /></g>
      </>
    ),
    ink2: '#FFFFFF',
  },
  {
    id: 'stars',
    match: /dưới sao/i,
    bg: '#14307E',
    ink: '#FFFFFF',
    title: ['Đêm phim', 'dưới sao'],
    pos: 'top',
    blurb: 'Xem phim trên bãi cỏ với màn chiếu lớn, bắp rang và chăn mỏng. Hàng H là ghế lười cho hai người.',
    art: (
      <>
        <rect width="300" height="450" fill="#0D1F57" />
        {[[24, 150], [60, 128], [110, 150], [250, 134], [280, 160], [210, 118], [160, 132], [36, 214], [270, 226], [14, 260], [288, 280]].map(([x, y], i) => <Star key={x} x={x} y={y} r={i % 3 ? 1.8 : 3} f="#FFE9A8" />)}
        <path d="m58 186 184-14v118L58 276z" fill="#FFF3D6" />
        <path d="M150 268c-34-20-44-38-36-54 8-14 28-10 36 4 8-14 28-18 36-4 8 16-2 34-36 54z" fill="#F2385A" />
        <path d="M74 276v44M226 288v32" stroke="#050D2B" strokeWidth="6" />
        <path d="M0 330c70-34 220-34 300 0v120H0z" fill="#14533B" /><path d="M0 376c90-30 210-30 300 0v74H0z" fill="#0C3A29" />
        <g fill="#050D2B"><circle cx="134" cy="372" r="13" /><circle cx="162" cy="375" r="12" /><path d="M112 414c0-20 10-28 22-28s16 6 16 6 4-5 13-5c12 0 21 9 21 27z" /></g>
        <path d="M206 400h26l-4 26h-18z" fill="#F2385A" /><g fill="#FFE9A8"><circle cx="211" cy="398" r="6" /><circle cx="220" cy="394" r="7" /><circle cx="228" cy="399" r="6" /></g>
      </>
    ),
    ink2: '#FFF3D6',
  },
  {
    id: 'arena',
    match: /arena cup/i,
    bg: '#FF5B1F',
    ink: '#1D0700',
    title: ['Arena', 'Cup'],
    pos: 'bottom',
    big: true,
    blurb: 'Trận chung kết giải sinh viên với bình luận trực tiếp và mini game cho khán giả.',
    art: (
      <>
        <rect width="300" height="450" fill="#14100E" />
        <path d="M150 0 40 300h220z" fill="#2A1A12" /><path d="M150 0 92 300h116z" fill="#46240F" />
        <path d="M96 74h108v52c0 40-22 66-54 66s-54-26-54-66z" fill="#FF7A2E" />
        <path d="M96 88H60c0 44 14 62 44 66M204 88h36c0 44-14 62-44 66" stroke="#FF7A2E" strokeWidth="12" fill="none" />
        <path d="M138 188h24v36h-24z" fill="#D9480F" /><path d="M108 224h84v20h-84z" fill="#FF7A2E" />
        <path d="M118 74h16v46c0 30 8 50 20 66-22-6-36-30-36-60z" fill="#FFC08A" />
        <path d="m152 100-18 34h16l-6 28 26-38h-17l9-24z" fill="#14100E" />
      </>
    ),
    ink2: '#FFFFFF',
  },
  {
    id: 'talk',
    match: /talkshow/i,
    bg: '#BFA8FF',
    ink: '#1B0F45',
    title: ['Sinh viên', 'thời AI'],
    pos: 'top',
    blurb: 'Trò chuyện về học và làm việc cùng AI.',
    art: (
      <>
        <rect width="300" height="450" fill="#CDBBFF" />
        <path d="M30 190h170a22 22 0 0 1 22 22v64a22 22 0 0 1-22 22H92l-34 34v-34H30a22 22 0 0 1-22-22v-64a22 22 0 0 1 22-22z" fill="#1B0F45" />
        <path d="M270 300H152a20 20 0 0 0-20 20v46a20 20 0 0 0 20 20h72l28 30v-30h18a20 20 0 0 0 20-20v-46a20 20 0 0 0-20-20z" fill="#FF5E3A" />
        <g fill="#CDBBFF"><circle cx="76" cy="244" r="10" /><circle cx="114" cy="244" r="10" /><circle cx="152" cy="244" r="10" /></g>
      </>
    ),
    ink2: '#1B0F45',
  },
];

const FALLBACK = { id: 'other', bg: '#1F3A5F', ink: '#FFFFFF', ink2: '#FFFFFF', pos: 'bottom', art: <><rect width="300" height="450" fill="#28507F" /><circle cx="150" cy="160" r="92" fill="#FFD23F" /><path d="m124 112 82 48-82 48z" fill="#1F3A5F" /></> };

const BACKDROPS = ['#1F3A5F', '#7A1F3D', '#0A7148', '#3A238F', '#8A3B12', '#0B5563'];
export const styleOf = (m = {}) =>
  ART.find((a) => a.match.test(m.title || '')) || { ...FALLBACK, bg: BACKDROPS[(Number(m.movieId) || 0) % BACKDROPS.length] };

/** Danh sách dự phòng khi chưa bật server, để trang demo vẫn xem được. */
export const SAMPLE = ART.filter((a) => a.id !== 'talk').map((a, i) => ({ key: a.id, movieId: null, title: a.title.join(' '), order: i }));

export default function Poster({ m, className = '' }) {
  const s = styleOf(m);
  const realImage = m.posterUrl && !m.posterUrl.includes('placehold.co'); // ảnh admin tải lên luôn được ưu tiên
  if (realImage) {
    return <span className={`dm-poster ${className}`}><img src={imgUrl(m.posterUrl)} alt="" /></span>;
  }
  return (
    <span className={`dm-poster ${className}`} aria-hidden="true">
      <svg viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice">{s.art}</svg>
      <span className={`dm-poster-title is-${s.pos} ${s.big ? 'is-big' : ''}`} style={{ color: s.ink2 }}>
        {(s.title || [m.title]).map((l) => <span key={l}>{l}</span>)}
      </span>
    </span>
  );
}
