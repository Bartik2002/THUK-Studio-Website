import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowLeft, Moon, Smartphone, Sun } from 'lucide-react'
import './products.css'

const detail = '/products/rflx365-ai'
const access = 'mailto:hello@thuk.studio?subject=RFLX365%20AI%20access%20request'
const views = [
  ['Dark', 'dashboard', Moon],
  ['Light', 'light', Sun],
  ['Mobile', 'mobile', Smartphone],
]

function usePageTitle(name) {
  useEffect(() => {
    document.title = name + ' | THUK Studio'
    return () => { document.title = 'THUK.STUDIO — Building next-gen brands' }
  }, [name])
}

export function Products() {
  usePageTitle('Products')
  return (
    <main className="studio-products section-dark">
      <h1>PRODUCTS<span>.</span></h1>
      <div className="product-list">
        <Link to={detail} className="studio-item">
          <div className="product-art">
            <img src="/products/rflx-dashboard.webp" alt="RFLX365 daily habits and focus dashboard" />
          </div>
          <div className="product-meta">01 / PERSONAL GROWTH</div>
          <h2>RFLX365 AI <ArrowUpRight /></h2>
          <p>Track habits, set aside focus time and see what changed over the week with RFLX AI.</p>
        </Link>
        <a href="/crt.os" className="studio-item">
          <div className="product-art">
            <img src="/crt-media/dashboard.webp" alt="CRT.OS content planning dashboard" />
          </div>
          <div className="product-meta">02 / CREATOR TOOLS</div>
          <h2>CRT.OS <ArrowUpRight /></h2>
          <p>Turn research into scripts, plan shots and organise your publishing calendar.</p>
        </a>
      </div>
    </main>
  )
}

export function Rflx() {
  usePageTitle('RFLX365 AI')
  const [view, setView] = useState(0)
  const [label, asset] = views[view]
  return (
    <main className="studio-products section-dark">
      <Link to="/products" className="products-back"><ArrowLeft size={16}/> ALL PRODUCTS</Link>
      <div className="rflx-lead">
        <div>
          <h1>RFLX365 AI<span>.</span></h1>
          <h2>Reflect. Refine. Repeat.</h2>
          <p>Build a routine around your day. Check off habits, log your energy and start a focus timer from one dashboard.</p>
          <p>At the end of the week, ask RFLX AI what helped you stay consistent. You choose which records it can use.</p>
          <a className="rflx-access" href={access}>Request access <ArrowUpRight size={20}/></a>
        </div>
        <figure>
          <div className="preview-stage">
            <img src={'/products/rflx-' + asset + '.webp'} alt={label + ' preview of the RFLX365 AI dashboard with sample habits and daily progress'} />
          </div>
          <figcaption>
            <span className="product-meta">DASHBOARD PREVIEW</span>
            <div role="group" aria-label="Choose a dashboard preview">
              {views.map(([name, key, Icon], i) =>
                <button key={key} aria-pressed={i === view} onClick={() => setView(i)}>
                  <Icon size={15} aria-hidden="true"/>{name}
                </button>
              )}
            </div>
          </figcaption>
        </figure>
      </div>
    </main>
  )
}
