import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Heart, X } from 'lucide-react';

function elapsedRelationship() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const now = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour - 7, +p.minute, +p.second);
  let years = 0, months = 0;
  while (Date.UTC(2019 + years + 1, 1, 21, -7) <= now) years++;
  let cursor = Date.UTC(2019 + years, 1, 21, -7);
  while (Date.UTC(2019 + years, 2 + months, 21, -7) <= now) {
    cursor = Date.UTC(2019 + years, 2 + months, 21, -7);
    months++;
  }
  const rest = now - cursor;
  return { years, months, days: Math.floor(rest / 86400000), hours: Math.floor(rest / 3600000) % 24, minutes: Math.floor(rest / 60000) % 60, seconds: Math.floor(rest / 1000) % 60 };
}

function Timer() {
  const [time, setTime] = useState(elapsedRelationship);
  useEffect(() => {
    const id = setInterval(() => setTime(elapsedRelationship()), 1000);
    return () => clearInterval(id);
  }, []);
  return <div className="love-time-grid">{[['năm', time.years], ['tháng', time.months], ['ngày', time.days], ['giờ', time.hours], ['phút', time.minutes], ['giây', time.seconds]].map(([label, value]) => <div key={label}><b>{String(value).padStart(2, '0')}</b><span>{label}</span></div>)}</div>;
}

export function JourneyProgress({ active, onTree, onLetters, onHeart }) {
  const steps = [{ label: 'Cây thông', action: onTree }, { label: 'Những lá thư', action: onLetters }, { label: 'Thời gian bên nhau', action: onHeart }];
  return <nav className="journey-progress" aria-label="Hành trình Giáng sinh">{steps.map((step, index) => <button key={step.label} className={index === active ? 'is-current' : index < active ? 'is-visited' : ''} onClick={step.action} aria-current={index === active ? 'step' : undefined}><i>{index < active ? '✓' : `0${index + 1}`}</i><span>{step.label}</span></button>)}</nav>;
}

function Envelope({ card, index, onOpen }) {
  const tilt = [-1.4, .9, -.5, 1.25, -.8][index % 5];
  return <button className={`envelope envelope-variant-${index % 5}`} style={{ '--mail-tilt': `${tilt}deg` }} onClick={onOpen} aria-label={`Mở thư: ${card.title}`}>
    <span className="envelope-back" aria-hidden="true"/>
    <span className="envelope-flap" aria-hidden="true"/>
    <span className="envelope-thumb"><img src={card.src} alt=""/><i aria-hidden="true"/></span>
    <span className="envelope-copy"><small>MỘT KỶ NIỆM</small><strong>{card.title}</strong><em>Mở thư <ArrowRight size={12}/></em></span>
    <span className="envelope-seal" aria-hidden="true">♡</span>
  </button>;
}

export function LoveLettersPage({ cards, onBack, onNext, onTree, onHeart }) {
  const [selected, setSelected] = useState(null);
  const [phase, setPhase] = useState('closed');
  const [typed, setTyped] = useState('');
  const timer = useRef(null);
  const card = cards.find(item => item.id === selected);

  useEffect(() => {
    if (!card) return undefined;
    if (phase === 'opening') {
      timer.current = window.setTimeout(() => setPhase('open'), 1040);
    } else if (phase === 'open') {
      let index = 0;
      setTyped('');
      timer.current = window.setInterval(() => {
        index += 1;
        setTyped(card.wish.slice(0, index));
        if (index >= card.wish.length) window.clearInterval(timer.current);
      }, 28);
    } else if (phase === 'closing') {
      timer.current = window.setTimeout(() => { setSelected(null); setPhase('closed'); }, 680);
    }
    return () => { window.clearTimeout(timer.current); window.clearInterval(timer.current); };
  }, [card, phase]);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape' && selected && phase !== 'closing') {
        event.preventDefault();
        setPhase('closing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, phase]);

  const close = () => { if (phase !== 'closing') setPhase('closing'); };
  return <section className="letters-page journey-page">
    <header className="journey-header letters-header"><button className="back-action" onClick={onBack}><ArrowLeft/> Cây thông</button><JourneyProgress active={1} onTree={onTree} onLetters={() => {}} onHeart={onHeart}/></header>
    <div className="letters-heading"><span>NHỮNG ĐIỀU ANH CẤT GIỮ</span><h1>Thư gửi <em>em.</em></h1><p>Mỗi phong thư là một ngày anh muốn được nhớ cùng em.</p></div>
    {card ? <div className={`letter-open-scene phase-${phase}`}>
      <div className="letter-envelope-stage" aria-hidden="true"><div className="letter-envelope-body"><i className="letter-envelope-flap"/><i className="letter-envelope-fold"/><b className="letter-wax-seal">♡</b></div></div>
      <article className="letter-paper-sheet" aria-label={`Thư: ${card.title}`}>
        <button className="letter-close" onClick={close} aria-label="Gấp thư lại"><X size={17}/><span>Gấp thư lại</span></button>
        <div className="letter-photo"><img src={card.src} alt={card.title}/><span>ẢNH KỶ NIỆM</span></div>
        <div className="letter-paper-copy"><span>GỬI EM,</span><h2>{card.title}</h2><p>{phase === 'opening' ? '' : typed}<i className="type-caret"/></p><small>— Anh, trong một mùa Giáng sinh</small></div>
      </article>
    </div> : <div className="letter-collection">{cards.map((item, index) => <Envelope key={item.id} card={item} index={index} onOpen={() => { setSelected(item.id); setPhase('opening'); }}/>)}</div>}
    <footer className="journey-footer letters-footer"><button className="secondary-action" onClick={onBack}><ArrowLeft/> Quay lại cây thông</button><span>25 mảnh ghép · một câu chuyện của chúng mình</span><button className="primary-action" onClick={onNext}>Đếm ngày bên nhau <ArrowRight/></button></footer>
  </section>;
}

export function RelationshipTimePage({ onBack, onTree, onLetters, onGift }) {
  return <section className="heart-page journey-page">
    <header className="journey-header heart-header"><button className="back-action" onClick={onLetters}><ArrowLeft/> Những lá thư</button><JourneyProgress active={2} onTree={onTree} onLetters={onLetters} onHeart={() => {}}/></header>
    <div className="heart-heading"><span>OUR LOVE STORY · TỪ NGÀY ẤY ĐẾN BÂY GIỜ</span><h1>Thời gian trôi,<br/><em>mình vẫn chọn nhau.</em></h1><p>Từng ngày cạnh em, vẫn là điều anh trân quý nhất.</p></div>
    <div className="heart-details"><Timer/><div className="heart-sign">Mãi thương em <Heart size={18}/></div><p className="heart-ending">Giáng sinh năm nay, năm sau và thật nhiều năm sau nữa, anh mong chúng ta vẫn cùng nhau viết tiếp câu chuyện này.</p><div className="heart-actions"><button className="secondary-action" onClick={onTree}><ArrowLeft/> Trở lại cây thông</button><button className="primary-action" onClick={onGift}>Mở lại món quà <Heart size={16}/></button></div></div>
  </section>;
}
