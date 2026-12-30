import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function GiftOpening({ phase, onOpen }) {
  const reduce = useReducedMotion();
  const flecks = useMemo(() => Array.from({ length: reduce ? 10 : 28 }, (_, i) => ({
    left: `${(i * 37 + 8) % 100}%`, top: `${(i * 53 + 7) % 100}%`, delay: `${-(i % 9) * 0.62}s`, size: i % 6 === 0 ? 4 : 2 + (i % 2),
  })), [reduce]);
  return <motion.main className={`gift-opening ${phase === 'opening' ? 'is-opening' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.055, filter: 'blur(12px)' }} transition={{ duration: reduce ? 0.28 : 0.85, ease: [0.2, 0.8, 0.2, 1] }}>
    <div className="gift-backdrop" aria-hidden="true"><i className="gift-bokeh bokeh-one"/><i className="gift-bokeh bokeh-two"/><i className="gift-bokeh bokeh-three"/><i className="gift-bokeh bokeh-four"/>{flecks.map((f, i) => <i key={i} className="gift-fleck" style={{ left: f.left, top: f.top, animationDelay: f.delay, width: f.size, height: f.size }} />)}</div>
    <div className="gift-frame">
      <motion.div className="gift-intro" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.8 }}>
        <span className="gift-kicker">A CHRISTMAS KEEPSAKE</span>
        <h1>A Christmas<br/><em>Gift For You</em></h1>
        <p>Anh có một món quà nhỏ<br className="gift-mobile-break"/> dành riêng cho em...</p>
      </motion.div>
      <button className="gift-object-button" onClick={onOpen} disabled={phase !== 'closed'} aria-label="Chạm để mở món quà Giáng sinh" aria-busy={phase === 'opening'}>
        <span className="gift-light-core"/><span className="gift-light-ray ray-a"/><span className="gift-light-ray ray-b"/><span className="gift-light-ray ray-c"/>
        <span className="gift-box" aria-hidden="true">
          <span className="gift-box-front"><span className="gift-band-vertical"/><span className="gift-band-horizontal"/><span className="gift-box-shine"/></span>
          <span className="gift-box-side"/><span className="gift-lid"><span className="gift-lid-band"/><span className="gift-bow bow-left"/><span className="gift-bow bow-right"/><span className="gift-bow-knot"/></span>
        </span>
      </button>
      <motion.div className="gift-receiver" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.75 }}>
        <span>GỬI ĐẾN EM</span><b>Gói bằng tất cả yêu thương,</b><small>chỉ dành riêng cho người anh thương.</small>
      </motion.div>
      <motion.button className="unwrap-button" onClick={onOpen} disabled={phase !== 'closed'} whileHover={reduce ? undefined : { y: -2 }} whileTap={{ scale: 0.98 }}>
        {phase === 'opening' ? 'Món quà đang mở...' : 'Mở món quà của anh'}<span aria-hidden="true">✦</span>
      </motion.button>
      <span className="gift-signature">MERRY CHRISTMAS · ANH THƯƠNG EM</span>
    </div>
  </motion.main>;
}
