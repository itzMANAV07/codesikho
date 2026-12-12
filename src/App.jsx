import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import { languages } from './languages';
import { getAIResponse } from './aiService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
/* eslint-disable no-unused-vars */

const welcomeCopyByLanguage = {
  en: { eyebrow: 'A coding tutor in your language', title: 'Learn to code in your language', description: 'Ask about an error, a programming concept, or the code you’re working on. Replies are in English.', placeholder: 'Ask CodeSikho' },
  hi: { eyebrow: 'आपकी भाषा में कोडिंग ट्यूटर', title: 'अपनी भाषा में कोडिंग सीखें', description: 'किसी error, programming concept या अपने code के बारे में पूछें। जवाब हिंदी में मिलेंगे।', placeholder: 'CodeSikho से पूछें' },
  ta: { eyebrow: 'உங்கள் மொழியில் நிரலாக்க வழிகாட்டி', title: 'உங்கள் மொழியில் நிரலாக்கத்தைக் கற்றுக்கொள்ளுங்கள்', description: 'பிழை, நிரலாக்கக் கருத்து அல்லது உங்கள் code பற்றி கேளுங்கள். பதில்கள் தமிழில் கிடைக்கும்.', placeholder: 'CodeSikho-விடம் கேளுங்கள்' },
  te: { eyebrow: 'మీ భాషలో కోడింగ్ బోధకుడు', title: 'మీ భాషలో కోడింగ్ నేర్చుకోండి', description: 'ఎర్రర్, ప్రోగ్రామింగ్ భావన లేదా మీ కోడ్ గురించి అడగండి. సమాధానాలు తెలుగులో వస్తాయి.', placeholder: 'CodeSikhoని అడగండి' },
  bn: { eyebrow: 'আপনার ভাষায় কোডিং শিক্ষক', title: 'নিজের ভাষায় কোডিং শিখুন', description: 'কোনো error, programming concept বা আপনার code সম্পর্কে জিজ্ঞাসা করুন। উত্তর বাংলায় পাবেন।', placeholder: 'CodeSikho-কে জিজ্ঞাসা করুন' },
  kn: { eyebrow: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿನ ಕೋಡಿಂಗ್ ಶಿಕ್ಷಕ', title: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೋಡಿಂಗ್ ಕಲಿಯಿರಿ', description: 'ದೋಷ, ಪ್ರೋಗ್ರಾಮಿಂಗ್ ಪರಿಕಲ್ಪನೆ ಅಥವಾ ನಿಮ್ಮ ಕೋಡ್ ಬಗ್ಗೆ ಕೇಳಿ. ಉತ್ತರಗಳು ಕನ್ನಡದಲ್ಲಿ ಬರುತ್ತವೆ.', placeholder: 'CodeSikho ಅನ್ನು ಕೇಳಿ' },
  ml: { eyebrow: 'നിങ്ങളുടെ ഭാഷയിലെ കോഡിംഗ് അധ്യാപകൻ', title: 'നിങ്ങളുടെ ഭാഷയിൽ കോഡിംഗ് പഠിക്കൂ', description: 'ഒരു പിശക്, പ്രോഗ്രാമിംഗ് ആശയം, അല്ലെങ്കിൽ നിങ്ങളുടെ കോഡിനെക്കുറിച്ച് ചോദിക്കൂ. മറുപടികൾ മലയാളത്തിൽ ലഭിക്കും.', placeholder: 'CodeSikho-യോട് ചോദിക്കൂ' },
};
/* ─── syntax highlighter ─────────────────────────────────── */
function highlight(code, lang) {
  const language = ({ py: 'python', js: 'javascript' }[String(lang).toLowerCase()] || String(lang).toLowerCase());
  const kw = {
    python: ['def','class','import','from','return','if','else','elif','for','while','in','not','and','or','True','False','None','try','except','with','as','lambda','pass','break','continue','print','len','range','self','super','yield'],
    javascript: ['const','let','var','function','return','if','else','for','while','class','import','export','default','new','this','true','false','null','undefined','async','await','try','catch','finally','typeof','instanceof','switch','case','break'],
  }[language] || [];
  let s = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const heldTokens = [];
  const hold = html => {
    const marker = String.fromCharCode(0xE100 + heldTokens.length);
    heldTokens.push(html);
    return `\uE000${marker}\uE001`;
  };
  s = s.replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g, token => hold(`<em class="s">${token}</em>`));
  const comments = language === 'python' ? /#[^\n]*/g : /\/\/[^\n]*/g;
  s = s.replace(comments, token => hold(`<em class="c">${token}</em>`));
  s = s.replace(/\b(\d+\.?\d*)\b/g, token => hold(`<em class="n">${token}</em>`));
  kw.forEach(k => { s = s.replace(new RegExp(`\\b(${k})\\b`,'g'),'<em class="k">$1</em>'); });
  return s.replace(/\uE000([\uE100-\uF8FF])\uE001/g, (_, marker) => heldTokens[marker.charCodeAt(0) - 0xE100]);
}

/* ─── CodeBlock ──────────────────────────────────────────── */
function CodeBlock({ code, lang }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await copyToClipboard(code); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };
  const languageNames = { py: 'Python', python: 'Python', js: 'JavaScript', javascript: 'JavaScript' };
  const display = languageNames[String(lang).toLowerCase()] || (lang ? lang[0].toUpperCase() + lang.slice(1) : 'Code');
  return (
    <div className="cb">
      <div className="cb-bar">
        <span className="cb-lang">{display}</span>
          <button className="cb-copy" onClick={copy} aria-label="Copy code">
          {copied ? <><CheckIcon/> Copied</> : <><CopyIcon/> Copy code</>}
        </button>
      </div>
      <pre className="cb-pre"><code dangerouslySetInnerHTML={{__html: highlight(code, display)}}/></pre>
    </div>
  );
}

/* ─── Markdown renderer ──────────────────────────────────── */
function Prose({ text, isUser }) {
  const blocks = [];
  const re = /```(\w*)\n?([\s\S]*?)```/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) blocks.push(
      <div key={i++} className="md-wrap">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{text.slice(last, m.index)}</ReactMarkdown>
      </div>
    );
    blocks.push(<CodeBlock key={i++} lang={m[1]} code={m[2].trim()}/>);
    last = m.index + m[0].length;
  }
  if (last < text.length) blocks.push(
    <div key={i++} className="md-wrap">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text.slice(last)}</ReactMarkdown>
    </div>
  );
  return <div className={`prose${isUser ? ' prose-user' : ''}`}>{blocks}</div>;
}

function TypingProse({ text, onComplete }) {
  const [visibleText, setVisibleText] = useState('');
  const indexRef = useRef(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const parts = text.match(/\S+\s*/g) || [text];
    indexRef.current = 0;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisibleText(text);
      onCompleteRef.current();
      return undefined;
    }
    const timer = window.setInterval(() => {
      indexRef.current += 1;
      const nextIndex = indexRef.current;
      if (nextIndex >= parts.length) {
        window.clearInterval(timer);
        setVisibleText(text);
        onCompleteRef.current();
        return;
      }
      setVisibleText(parts.slice(0, nextIndex).join(''));
    }, 22);

    return () => window.clearInterval(timer);
  }, [text]);

  return <Prose text={visibleText} isUser={false}/>;
}

function AttachmentTray({ items, onRemove }) {
  if (!items.length) return null;
  return <>
    <div className="attachment-tray" aria-label="Files attached to this message">
      {items.map(item => <div key={item.id} className="attachment-chip">
        <DocumentIcon/><span title={item.file.name}>{item.file.name}</span>
        <button type="button" onClick={() => onRemove(item.id)} aria-label={`Remove ${item.file.name}`} title="Remove file">×</button>
      </div>)}
    </div>
    <p className="attachment-note">We’ll extract relevant text and send it with your question.</p>
  </>;
}

/* ─── Icons ──────────────────────────────────────────────── */
const CopyIcon    = () => (<svg aria-hidden="true" focusable="false" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>);
const CheckIcon   = () => (<svg aria-hidden="true" focusable="false" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>);
const InstallIcon = () => (<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 16v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4"/></svg>);
const SendIcon    = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>);
const PlusIcon    = () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>);
const MenuIcon    = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>);
const SearchIcon  = () => (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>);
const LanguageIcon = () => (<svg aria-hidden="true" focusable="false" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h11M9.5 4v2m5.5 0c-.5 4-3 7-7 9M6 9c1.3 2 3.1 3.7 5.5 4.8M14 20l3.2-8 3.2 8m-5.2-2.5h4"/></svg>);
const ChevronIcon = () => (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>);
const TrashIcon   = () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>);
const MoreIcon    = () => (<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>);
const ChatIcon    = () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>);
const ShareIcon   = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4"/></svg>);
const BookmarkIcon = ({ filled = false }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z"/></svg>);
const SummaryIcon = () => (<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h12M8 12h8M8 18h6M4 6h.01M4 12h.01M4 18h.01"/><path d="m18 16 .8 1.7 1.7.8-1.7.8L18 21l-.8-1.7-1.7-.8 1.7-.8L18 16Z"/></svg>);
const SystemIcon = () => (<svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>);
const PaperclipIcon = () => (<svg aria-hidden="true" focusable="false" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m21.4 11.1-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.9 1.9 0 0 1-2.6-2.6l8.5-8.5"/></svg>);
const DocumentIcon = () => (<svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>);
const SettingsIcon = () => (<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></svg>);
const LockIcon = ({ locked = false }) => (<svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d={locked ? 'M8 10V7a4 4 0 0 1 8 0v3' : 'M8 10V7a4 4 0 0 1 7.5-2'}/></svg>);
const Spinner     = () => (<svg className="spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>);
const SunIcon     = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>);
const MoonIcon    = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>);
const MicIcon     = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M19 10a7 7 0 0 1-14 0"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>);
const StopIcon    = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>);

/* ─── Custom Logo ─────────────────────────────────────────── */
const Logo = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M5 7.5c4.1-.8 7.5.1 11 2.5v15c-3.5-2.4-6.9-3.3-11-2.5v-15Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M27 7.5c-4.1-.8-7.5.1-11 2.5v15c3.5-2.4 6.9-3.3 11-2.5v-15Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="m11 14-2 2 2 2m10-4 2 2-2 2m-3-5-2 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const LogoAvatar = Logo;

/* ─── Helpers ────────────────────────────────────────────── */
const ts = () => new Date().toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'});

const getTitle = (messages) => {
  const first = messages.find(m => m.role === 'user');
  if (!first) return 'New chat';
  return first.text.slice(0, 36) + (first.text.length > 36 ? '…' : '');
};

// Max chars allowed in textarea
const MAX_INPUT = 500;
const STORAGE_KEYS = { chats: 'codesikho.chats.v1', language: 'codesikho.language.v1', theme: 'codesikho.theme.v1', chatBackground: 'codesikho.chatBackground.v1', pin: 'codesikho.lockPin.v1' };
const PIN_LENGTH = 4;
const chatBackgrounds = [
  { name: 'Warm paper', background: '#f6f5f0', text: '#202820', muted: '#778076', accent: '#356b4b', accentSoft: '#e7eee7', user: '#e8ede6', border: '#deded4' },
  { name: 'Sky', background: '#eff6fb', text: '#202d38', muted: '#647787', accent: '#356f96', accentSoft: '#e0edf6', user: '#dcebf5', border: '#d2e1ea' },
  { name: 'Lavender', background: '#f5f0fa', text: '#302638', muted: '#7a6d84', accent: '#755aa0', accentSoft: '#ece4f4', user: '#e8def3', border: '#e0d6e9' },
  { name: 'Rose', background: '#fbf1f2', text: '#38262a', muted: '#856d72', accent: '#9b5261', accentSoft: '#f6e5e8', user: '#f4dfe3', border: '#ecd7db' },
  { name: 'Mint', background: '#eef7f0', text: '#233129', muted: '#68796e', accent: '#3f7654', accentSoft: '#e0eee3', user: '#deece1', border: '#d3e3d7' },
  { name: 'Night', background: '#1d2025', text: '#edeff1', muted: '#9aa0a8', accent: '#adc9f5', accentSoft: '#2d3440', user: '#303d51', border: '#3a3e45' },
];
const DEFAULT_CHAT_BACKGROUND = chatBackgrounds[0].background;
const validHexColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
const blendHex = (from, to, amount) => {
  const a = from.slice(1).match(/.{2}/g).map(value => parseInt(value, 16));
  const b = to.slice(1).match(/.{2}/g).map(value => parseInt(value, 16));
  return `#${a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, '0')).join('')}`;
};
const paletteFor = color => {
  const preset = chatBackgrounds.find(palette => palette.background === color);
  if (preset) return preset;
  const channels = color.slice(1).match(/.{2}/g).map(value => parseInt(value, 16) / 255);
  const luminance = channels.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
  const light = luminance > .45;
  const text = light ? '#202820' : '#f1f3f1';
  return { name: 'Custom', background: color, text, muted: blendHex(color, text, .62), accent: blendHex(color, text, light ? .52 : .7), accentSoft: blendHex(color, text, .12), user: blendHex(color, text, light ? .12 : .24), border: blendHex(color, text, .2) };
};
const bytesToBase64 = bytes => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const base64ToBytes = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
const deriveChatPinKey = async (pin, salt) => {
  if (!window.crypto?.subtle) throw new Error('PIN protection requires localhost or a secure HTTPS connection.');
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
};
const createChatPin = async pin => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveChatPinKey(pin, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const check = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode('CodeSikho locked chats v1'));
  return { key, metadata: { salt: bytesToBase64(salt), iv: bytesToBase64(iv), check: bytesToBase64(new Uint8Array(check)) } };
};
const verifyChatPin = async (pin, metadata) => {
  const key = await deriveChatPinKey(pin, base64ToBytes(metadata.salt));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(metadata.iv) }, key, base64ToBytes(metadata.check));
  return new TextDecoder().decode(plain) === 'CodeSikho locked chats v1' ? key : null;
};
const encryptChat = async (chat, key) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(chat)));
  return { id: chat.id, locked: true, encrypted: true, iv: bytesToBase64(iv), data: bytesToBase64(new Uint8Array(data)) };
};
const decryptChat = async (chat, key) => {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(chat.iv) }, key, base64ToBytes(chat.data));
  return JSON.parse(new TextDecoder().decode(plain));
};
const encodeSharePayload = value => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const readSharedChat = () => {
  try {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('chat');
    if (!token) return null;
    const binary = atob(token.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(payload.messages) || !payload.messages.length) return null;
    const messages = payload.messages.filter(message =>
      message && ['user', 'ai'].includes(message.role) && typeof message.text === 'string'
    );
    return messages.length ? {
      messages,
      lang: languages.some(item => item.code === payload.lang) ? payload.lang : 'en',
      background: validHexColor(payload.background) ? payload.background : DEFAULT_CHAT_BACKGROUND,
    } : null;
  } catch {
    return null;
  }
};
const historyFromMessages = messages => messages
  .filter(message => !message.isSummary)
  .map(message => ({ role: message.role === 'ai' ? 'assistant' : 'user', content: message.documentContext ? `${message.text}\n\n${message.documentContext}` : message.text }));
const readStored = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};
const copyToClipboard = async text => {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return; } catch { /* Use the local fallback when clipboard permission is denied. */ }
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('Clipboard is unavailable');
};
const readChats = () => {
  const chats = readStored(STORAGE_KEYS.chats, []);
  if (!Array.isArray(chats)) return [];
  // Older read-only locks were not protected with a PIN; keep their contents and make them editable.
  return chats.map(chat => chat.locked && !chat.encrypted ? { ...chat, locked: false } : chat);
};

function PinCodeInput({ id, label, value, onChange, autoFocus = false, autoComplete = 'off', disabled = false, required = false }) {
  const inputs = useRef([]);
  const focusInput = index => window.requestAnimationFrame(() => inputs.current[index]?.focus());
  const changeAt = (index, raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, PIN_LENGTH - index);
    if (!digits) {
      if (value[index]) onChange(value.slice(0, index) + value.slice(index + 1));
      return;
    }
    onChange((value.slice(0, index) + digits + value.slice(index + digits.length)).slice(0, PIN_LENGTH));
    focusInput(Math.min(index + digits.length, PIN_LENGTH - 1));
  };

  return <div className="pin-inputs" role="group" aria-label={label}>
    {Array.from({ length: PIN_LENGTH }, (_, index) => (
      <input
        key={`${id}-${index}`}
        ref={element => { inputs.current[index] = element; }}
        id={`${id}-${index}`}
        className="pin-digit"
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete={index === 0 ? autoComplete : 'off'}
        aria-label={`${label}, digit ${index + 1} of ${PIN_LENGTH}`}
        placeholder="_"
        value={value[index] || ''}
        maxLength={PIN_LENGTH}
        autoFocus={autoFocus && index === 0}
        disabled={disabled}
        required={required && index === 0}
        onChange={event => changeAt(index, event.target.value)}
        onPaste={event => {
          const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, PIN_LENGTH - index);
          if (!pasted) return;
          event.preventDefault();
          changeAt(index, pasted);
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft' && index > 0) { event.preventDefault(); focusInput(index - 1); }
          if (event.key === 'ArrowRight' && index < PIN_LENGTH - 1) { event.preventDefault(); focusInput(index + 1); }
          if (event.key === 'Backspace' && !value[index] && index > 0) {
            event.preventDefault();
            const previous = Math.min(index - 1, value.length - 1);
            if (previous >= 0) onChange(value.slice(0, previous) + value.slice(previous + 1));
            focusInput(Math.max(previous, 0));
          }
        }}
      />
    ))}
  </div>;
}

/* ═══════════════════════════════════════════════════════════
   APP
═══════════════════════════════════════════════════════════ */
export default function App() {
  const [sharedChat]                  = useState(readSharedChat);
  const [msgs, setMsgs]               = useState(() => sharedChat?.messages || []);
  const [input, setInput]             = useState('');
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading]         = useState(false);
  const [lang, setLang]               = useState(() => sharedChat?.lang || readStored(STORAGE_KEYS.language, 'en'));
  const [history, setHistory]         = useState(() => historyFromMessages(sharedChat?.messages || []));
  const [isMobile, setIsMobile]       = useState(() => window.innerWidth <= 760);
  const [sidebar, setSidebar]         = useState(() => window.innerWidth > 760);
  const isMobileRef                   = useRef(window.innerWidth <= 760);
  const [langOpen, setLangOpen]       = useState(false);
  const [themeMode, setThemeMode]     = useState(() => {
    const saved = readStored(STORAGE_KEYS.theme, 'system');
    // Older releases stored a boolean, so use the new system default on upgrade.
    return ['system', 'light', 'dark'].includes(saved) ? saved : 'system';
  });
  const [systemDark, setSystemDark]   = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches || false);
  const dark = themeMode === 'system' ? systemDark : themeMode === 'dark';
  const [chatBackground, setChatBackground] = useState(() => {
    const stored = readStored(STORAGE_KEYS.chatBackground, DEFAULT_CHAT_BACKGROUND);
    return sharedChat?.background || (validHexColor(stored) ? stored : DEFAULT_CHAT_BACKGROUND);
  });
  const [locked, setLocked]           = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installStatus, setInstallStatus] = useState('');
  const [appInstalled, setAppInstalled] = useState(() => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
  const [copiedResponseId, setCopiedResponseId] = useState(null);
  const [pinMetadata, setPinMetadata] = useState(() => readStored(STORAGE_KEYS.pin, null));
  const [pinDialogMode, setPinDialogMode] = useState('');
  const [pinEntry, setPinEntry]       = useState('');
  const [pinConfirm, setPinConfirm]   = useState('');
  const [newPinEntry, setNewPinEntry] = useState('');
  const [forgotPinConfirmed, setForgotPinConfirmed] = useState(false);
  const [pinError, setPinError]       = useState('');
  const [pinBusy, setPinBusy]         = useState(false);
  const [lockedFolderOpen, setLockedFolderOpen] = useState(false);
  const [unlockedChats, setUnlockedChats] = useState([]);
  const [pinKey, setPinKey]           = useState(null);
  const [activeLockedId, setActiveLockedId] = useState(null);
  const [listening, setListening]     = useState(false);
  const [error, setError]             = useState('');
  const recognitionRef                = useRef(null);

  const [chats, setChats]             = useState(readChats);
  const [activeChatId, setActiveChatId] = useState(null);
  const [activeChatTitle, setActiveChatTitle] = useState('');
  const [animateMessageId, setAnimateMessageId] = useState(null);
  const [shareUrl, setShareUrl]       = useState('');
  const [shareOpen, setShareOpen]     = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [openChatMenuId, setOpenChatMenuId] = useState(null);
  const [expandedSavedChats, setExpandedSavedChats] = useState(() => new Set());
  const [pendingJumpId, setPendingJumpId] = useState(null);

  const endRef = useRef(null);
  const taRef  = useRef(null);
  const fileInputRef = useRef(null);
  const messageRefs = useRef({});

  useEffect(() => {
    const onInstallPrompt = event => { event.preventDefault(); setInstallPrompt(event); };
    const onInstalled = () => { setAppInstalled(true); setInstallPrompt(null); setInstallStatus('CodeSikho is installed on this device.'); };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({behavior:'smooth'}); }, [msgs, loading]);
  useEffect(() => {
    if (pendingJumpId == null) return;
    const target = messageRefs.current[pendingJumpId];
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setPendingJumpId(null);
  }, [pendingJumpId, activeChatId, msgs]);
  useEffect(() => {
    const syncLayout = () => {
      const mobile = window.innerWidth <= 760;
      if (isMobileRef.current === mobile) return;
      isMobileRef.current = mobile;
      setIsMobile(mobile);
      setSidebar(!mobile);
    };
    window.addEventListener('resize', syncLayout);
    return () => window.removeEventListener('resize', syncLayout);
  }, []);
  useEffect(() => {
    if (!isMobile || !sidebar) return;
    const closeOnEscape = event => { if (event.key === 'Escape') setSidebar(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isMobile, sidebar]);
  useEffect(() => {
    if (!shareOpen && !settingsOpen && !pinDialogMode) return;
    const closeOnEscape = event => {
      if (event.key === 'Escape') { setShareOpen(false); setSettingsOpen(false); setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setPinError(''); }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [shareOpen, settingsOpen, pinDialogMode]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(chats)); } catch { /* Storage may be disabled or full. */ } }, [chats]);
  useEffect(() => {
    const closeChatMenu = event => { if (!event.target.closest?.('.chat-menu-wrap')) setOpenChatMenuId(null); };
    document.addEventListener('pointerdown', closeChatMenu);
    return () => document.removeEventListener('pointerdown', closeChatMenu);
  }, []);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.language, JSON.stringify(lang)); } catch { /* Storage may be disabled. */ } }, [lang]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(themeMode)); } catch { /* Storage may be disabled. */ } }, [themeMode]);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const update = event => setSystemDark(event.matches);
    setSystemDark(media.matches);
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    const splashColor = dark ? '#171b18' : '#f6f5f0';
    document.documentElement.dataset.appTheme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', splashColor);
    document.querySelector('link[rel="manifest"]')?.setAttribute('href', `/manifest.json?theme=${dark ? 'dark' : 'light'}`);
    try { document.cookie = `codesikho-app-theme=${dark ? 'dark' : 'light'}; Max-Age=31536000; Path=/; SameSite=Lax; Secure`; } catch { /* Theme still applies locally if cookies are disabled. */ }
  }, [dark]);
  useEffect(() => {
    const launchScreen = document.getElementById('launch-screen');
    if (!launchScreen) return;
    const frame = window.requestAnimationFrame(() => launchScreen.classList.add('leaving'));
    const timer = window.setTimeout(() => launchScreen.remove(), 260);
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timer); };
  }, []);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.chatBackground, JSON.stringify(chatBackground)); } catch { /* Storage may be disabled. */ } }, [chatBackground]);
  useEffect(() => { try { localStorage.removeItem('codesikho.chatImage.v1'); } catch { /* Ignore unavailable local storage. */ } }, []);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.pin, JSON.stringify(pinMetadata)); } catch { /* Keep PIN settings local to this browser. */ } }, [pinMetadata]);


  // Close lang dropdown when clicking outside
  useEffect(() => {
    if (!langOpen) return;
    const close = () => setLangOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [langOpen]);

  const resize = () => {
    const t = taRef.current;
    if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; }
  };

  const onFilesSelected = event => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;
    if (attachments.length + selected.length > 3) { setError('Attach up to 3 files per message.'); return; }
    const accepted = new Set(['.pdf', '.doc', '.docx', '.txt', '.md', '.csv']);
    const extension = file => file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    if (selected.some(file => !accepted.has(extension(file)))) { setError('Use PDF, Word (.doc or .docx), TXT, Markdown, or CSV files.'); return; }
    if (selected.some(file => file.size > 5 * 1024 * 1024)) { setError('Each file must be under 5 MB.'); return; }
    const totalBytes = [...attachments.map(item => item.file.size), ...selected.map(file => file.size)].reduce((sum, size) => sum + size, 0);
    if (totalBytes > 8 * 1024 * 1024) { setError('Keep the total attachment size under 8 MB.'); return; }
    const addedAt = Date.now();
    setAttachments(previous => [...previous, ...selected.map((file, index) => ({ id: `${addedAt}-${index}`, file }))]);
    setError('');
  };

  const removeAttachment = id => setAttachments(previous => previous.filter(item => item.id !== id));

  /* ── Voice input ── */
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError('Voice input is not available in this browser.'); return; }

    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }

    const rec = new SR();
    rec.lang = { hi:'hi-IN', ta:'ta-IN', te:'te-IN', bn:'bn-IN', kn:'kn-IN', ml:'ml-IN' }[lang] || 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.onstart  = () => setListening(true);
    rec.onend    = () => setListening(false);
    rec.onerror  = (event) => {
      setListening(false);
      if (event.error === 'not-allowed') setError('Allow microphone access to use voice input.');
      else if (event.error !== 'no-speech' && event.error !== 'aborted') setError('Voice input stopped. Please try again.');
    };
    rec.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join('');
      setInput(t.slice(0, MAX_INPUT));
      resize();
    };
    recognitionRef.current = rec;
    rec.start();
  };

  /* ── Chat management ── */
  const newChat = async () => {
    setAnimateMessageId(null);
    if (msgs.length > 0) await saveCurrentChat();
    setMsgs([]); setHistory([]); setActiveChatId(null); setActiveChatTitle(''); setLocked(false); setActiveLockedId(null);
    setLockedFolderOpen(false); setUnlockedChats([]); setPinKey(null);
    setInput(''); setAttachments([]); setError('');
    if (taRef.current) taRef.current.style.height = 'auto';
  };

  const saveCurrentChat = async (currentMsgs = msgs, currentHistory = history, currentLocked = locked) => {
    if (currentMsgs.length === 0) return true;
    const existingTitle = chats.find(chat => chat.id === activeChatId)?.title;
    const title = activeChatTitle || existingTitle || getTitle(currentMsgs);
    if (currentLocked && activeLockedId) {
      if (!pinKey) { setError('Open Locked chats with your PIN before changing this conversation.'); return false; }
      const payload = { id: activeLockedId, title, messages: currentMsgs, history: currentHistory, lang };
      try {
        const encrypted = await encryptChat(payload, pinKey);
        const nextChats = chats.map(chat => chat.id === activeLockedId ? encrypted : chat);
        localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats));
        setChats(nextChats);
        setUnlockedChats(previous => previous.map(chat => chat.id === activeLockedId ? payload : chat));
        return true;
      } catch {
        setError('Could not save changes to this locked chat on your device.');
        return false;
      }
    }
    const id = activeChatId || Date.now();
    const existing = chats.find(chat => chat.id === id);
    const entry = { id, title, messages: currentMsgs, history: currentHistory, lang, locked: false };
    const nextChats = existing
      ? chats.map(chat => chat.id === id ? { ...chat, ...entry } : chat)
      : [entry, ...chats];
    setChats(nextChats);
    setActiveChatId(id);
    setActiveChatTitle(title);
    return true;
  };

  const loadChat = async (chat) => {
    setAnimateMessageId(null);
    if (msgs.length > 0) await saveCurrentChat();
    setMsgs(chat.messages || []); setHistory(chat.history || []);
    setLang(chat.lang || 'en'); setActiveChatId(chat.id); setActiveChatTitle(chat.title || ''); setLocked(false); setActiveLockedId(null); setOpenChatMenuId(null);
    setLockedFolderOpen(false); setUnlockedChats([]); setPinKey(null);
    setAttachments([]); setSidebar(!isMobile);
  };

  const deleteChat = (e, id) => {
    e.stopPropagation();
    if (chats.find(chat => chat.id === id)?.locked) return;
    setChats(prev => prev.filter(c => c.id !== id));
    if (activeChatId === id) { setMsgs([]); setHistory([]); setActiveChatId(null); setActiveChatTitle(''); setAnimateMessageId(null); setLocked(false); setActiveLockedId(null); }
  };

  const beginPinEntry = mode => {
    setSettingsOpen(false);
    setPinDialogMode(mode);
    setPinEntry(''); setPinConfirm(''); setNewPinEntry(''); setForgotPinConfirmed(false); setPinError('');
  };

  const lockActiveChat = async key => {
    if (!msgs.length) throw new Error('There is no chat to lock.');
    const id = activeChatId || Date.now();
    const payload = { id, title: activeChatTitle || getTitle(msgs), messages: msgs, history, lang };
    const encrypted = await encryptChat(payload, key);
    const nextChats = [encrypted, ...chats.filter(chat => chat.id !== id)];
    try { localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats)); }
    catch { throw new Error('There is not enough device storage to lock this chat. Remove older chats or images and try again.'); }
    setChats(nextChats);
    setMsgs([]); setHistory([]); setActiveChatId(null); setActiveChatTitle(''); setActiveLockedId(null); setLocked(false);
    setAttachments([]);
    setAnimateMessageId(null); setLockedFolderOpen(false); setUnlockedChats([]); setPinKey(null);
    setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setSettingsOpen(false);
  };

  const openLockedFolder = async () => {
    if (lockedFolderOpen) {
      if (activeLockedId && msgs.length) await saveCurrentChat();
      setLockedFolderOpen(false); setUnlockedChats([]); setPinKey(null);
      if (activeLockedId) {
        setMsgs([]); setHistory([]); setActiveChatId(null); setActiveLockedId(null); setLocked(false);
      }
      return;
    }
    const count = chats.filter(chat => chat.locked && chat.encrypted).length;
    if (!count) { setLockedFolderOpen(true); setUnlockedChats([]); return; }
    beginPinEntry('openFolder');
  };

  const loadLockedChat = async chat => {
    setAnimateMessageId(null);
    if (msgs.length) await saveCurrentChat();
    setMsgs(chat.messages); setHistory(chat.history || []); setLang(chat.lang || 'en');
    setActiveChatId(chat.id); setActiveLockedId(chat.id); setLocked(true);
    setAttachments([]);
    if (isMobile) setSidebar(false);
  };

  const unlockActiveChat = () => {
    if (!activeLockedId) return;
    beginPinEntry('unlockChat');
  };

  const deleteLockedChat = (event, id) => {
    event.stopPropagation();
    const nextChats = chats.filter(chat => chat.id !== id);
    try { localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats)); }
    catch { setError('Could not delete the locked chat from this device.'); return; }
    setChats(nextChats);
    setUnlockedChats(previous => previous.filter(chat => chat.id !== id));
    if (activeLockedId === id) {
      setMsgs([]); setHistory([]); setActiveChatId(null); setActiveLockedId(null); setLocked(false); setAnimateMessageId(null);
    }
  };

  const moveLockedChatToRecent = async (event, chat) => {
    event.stopPropagation();
    setOpenChatMenuId(null);
    const recentChat = { ...chat, locked: false, encrypted: false };
    const nextChats = [recentChat, ...chats.filter(item => item.id !== chat.id)];
    try { localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats)); }
    catch { setError('Could not move this chat to Recent chats because device storage is full.'); return; }
    setChats(nextChats);
    setUnlockedChats(previous => previous.filter(item => item.id !== chat.id));
    setMsgs(chat.messages || []); setHistory(chat.history || []); setLang(chat.lang || 'en');
    setActiveChatId(chat.id); setActiveChatTitle(chat.title || ''); setActiveLockedId(null); setLocked(false);
    setLockedFolderOpen(false); setUnlockedChats([]); setPinKey(null);
    setAnimateMessageId(null);
    if (isMobile) setSidebar(false);
  };

  const renameLockedChat = async chat => {
    setOpenChatMenuId(null);
    const title = window.prompt('Rename chat', chat.title || 'New chat');
    if (title === null) return;
    const nextTitle = title.trim().slice(0, 80);
    if (!nextTitle) return;
    if (!pinKey) { setError('Open Locked chats with your PIN before renaming a chat.'); return; }
    try {
      const encrypted = await encryptChat({ ...chat, title: nextTitle }, pinKey);
      const nextChats = chats.map(item => item.id === chat.id ? encrypted : item);
      localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats));
      setChats(nextChats);
      setUnlockedChats(previous => previous.map(item => item.id === chat.id ? { ...item, title: nextTitle } : item));
      if (activeLockedId === chat.id) setActiveChatTitle(nextTitle);
    } catch { setError('Could not rename this locked chat on your device.'); }
  };

  const submitPin = async event => {
    event.preventDefault();
    if (pinBusy) return;
    setPinBusy(true); setPinError('');
    try {
      if (pinDialogMode === 'forgotPinConfirm') {
        if (!forgotPinConfirmed) throw new Error('Confirm that you understand locked chats will be deleted.');
        const nextChats = chats.filter(chat => !(chat.locked && chat.encrypted));
        try {
          localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats));
          localStorage.removeItem(STORAGE_KEYS.pin);
        } catch {
          throw new Error('Could not reset PIN data on this device. Please check available storage and try again.');
        }
        setChats(nextChats); setPinMetadata(null); setUnlockedChats([]); setLockedFolderOpen(false); setPinKey(null);
        if (activeLockedId) {
          setMsgs([]); setHistory([]); setActiveChatId(null); setActiveLockedId(null); setLocked(false); setAnimateMessageId(null);
        }
        setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setNewPinEntry(''); setForgotPinConfirmed(false);
        return;
      }

      let key;
      if (pinDialogMode === 'setupLock') {
        if (!/^\d{4}$/.test(pinEntry)) throw new Error('Choose a 4-digit PIN.');
        if (pinEntry !== pinConfirm) throw new Error('The PINs do not match.');
        const created = await createChatPin(pinEntry);
        try { localStorage.setItem(STORAGE_KEYS.pin, JSON.stringify(created.metadata)); }
        catch { throw new Error('Could not save the PIN on this device.'); }
        setPinMetadata(created.metadata);
        key = created.key;
        setPinKey(key);
        await lockActiveChat(key);
        return;
      }

      // Keep accepting older 6–12 digit PINs so existing locked chats remain accessible.
      if (!/^\d{4}$/.test(pinEntry)) throw new Error('Enter your 4-digit PIN.');
      key = await verifyChatPin(pinEntry, pinMetadata);
      if (!key) throw new Error('That PIN is incorrect.');

      if (pinDialogMode === 'changePin') {
        if (!/^\d{4}$/.test(newPinEntry)) throw new Error('Choose a new 4-digit PIN.');
        if (newPinEntry !== pinConfirm) throw new Error('The new PINs do not match.');
        const created = await createChatPin(newPinEntry);
        const encryptedChats = chats.filter(chat => chat.locked && chat.encrypted);
        const decrypted = await Promise.all(encryptedChats.map(chat => decryptChat(chat, key)));
        const encryptedById = new Map();
        for (const chat of decrypted) encryptedById.set(chat.id, await encryptChat(chat, created.key));
        const nextChats = chats.map(chat => encryptedById.get(chat.id) || chat);
        const previousChats = localStorage.getItem(STORAGE_KEYS.chats);
        const previousPin = localStorage.getItem(STORAGE_KEYS.pin);
        try {
          localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats));
          localStorage.setItem(STORAGE_KEYS.pin, JSON.stringify(created.metadata));
        } catch {
          try {
            if (previousChats === null) localStorage.removeItem(STORAGE_KEYS.chats);
            else localStorage.setItem(STORAGE_KEYS.chats, previousChats);
            if (previousPin === null) localStorage.removeItem(STORAGE_KEYS.pin);
            else localStorage.setItem(STORAGE_KEYS.pin, previousPin);
          } catch { /* Best-effort rollback if device storage is unavailable. */ }
          throw new Error('Could not save the new PIN. Your existing PIN and chats were kept.');
        }
        setChats(nextChats); setPinMetadata(created.metadata); setPinKey(created.key);
        setUnlockedChats(decrypted); setPinDialogMode(''); setPinEntry(''); setNewPinEntry(''); setPinConfirm('');
      } else if (pinDialogMode === 'lockChat') {
        await lockActiveChat(key);
      } else if (pinDialogMode === 'openFolder') {
        const encryptedChats = chats.filter(chat => chat.locked && chat.encrypted);
        const decrypted = await Promise.all(encryptedChats.map(chat => decryptChat(chat, key)));
        setPinKey(key); setUnlockedChats(decrypted); setLockedFolderOpen(true);
        setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setNewPinEntry('');
      } else if (pinDialogMode === 'unlockChat') {
        const encrypted = chats.find(chat => chat.id === activeLockedId && chat.encrypted);
        if (!encrypted) throw new Error('This locked chat could not be found.');
        const decrypted = await decryptChat(encrypted, key);
        const nextChats = [ { ...decrypted, locked: false, encrypted: false }, ...chats.filter(chat => chat.id !== activeLockedId) ];
        try { localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextChats)); }
        catch { throw new Error('Could not move this chat back to Recent chats because device storage is full.'); }
        setChats(nextChats);
        setMsgs(decrypted.messages); setHistory(decrypted.history || []); setLang(decrypted.lang || 'en');
        setActiveChatId(decrypted.id); setActiveLockedId(null); setLocked(false);
        setLockedFolderOpen(false); setUnlockedChats([]); setPinKey(null);
        setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setNewPinEntry('');
      }
    } catch (error) {
      setPinError(error.message?.includes('operation') ? 'That PIN did not unlock the folder. Check it and try again.' : (error.message || 'Could not unlock chats.'));
    } finally {
      setPinBusy(false);
    }
  };

  const requestChatLockChange = () => {
    if (locked) { unlockActiveChat(); return; }
    if (!msgs.length) return;
    beginPinEntry(pinMetadata ? 'lockChat' : 'setupLock');
  };

  const toggleBookmark = async id => {
    const nextMsgs = msgs.map(message => message.id === id
      ? { ...message, bookmarked: !message.bookmarked }
      : message);
    setMsgs(nextMsgs);
    await saveCurrentChat(nextMsgs, history);
  };

  const jumpToMessage = id => {
    if (isMobile) setSidebar(false);
    window.requestAnimationFrame(() => messageRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  const openSavedAnswer = async (chat, messageId) => {
    setPendingJumpId(messageId);
    await loadChat(chat);
  };

  const toggleSavedAnswers = chatId => {
    setExpandedSavedChats(previous => {
      const next = new Set(previous);
      if (next.has(chatId)) next.delete(chatId);
      else next.add(chatId);
      return next;
    });
  };

  const shareChat = async (chat = null) => {
    const messages = chat?.id === activeChatId ? msgs : (chat?.messages || msgs);
    if (!messages.length) return;
    const sharedMessages = messages.map(({ documentContext, ...message }) => message);
    const token = encodeSharePayload({ messages: sharedMessages, lang: chat?.id === activeChatId ? lang : (chat?.lang || lang), background: chatBackground });
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#chat=${token}`;
    if (url.length > 60000) {
      setError('This chat is too long to share as a link.');
      return;
    }
    setShareUrl(url);
    setShareCopied(false);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CodeSikho chat', text: 'A coding conversation from CodeSikho', url });
        return;
      } catch (shareError) {
        if (shareError.name === 'AbortError') return;
      }
    }
    setShareOpen(true);
  };

  const togglePinnedChat = chat => {
    setOpenChatMenuId(null);
    const nextChats = chats.map(item => item.id === chat.id ? { ...item, pinned: !item.pinned } : item);
    setChats(nextChats);
  };

  const lockChat = async chat => {
    setOpenChatMenuId(null);
    await loadChat(chat);
    beginPinEntry(pinMetadata ? 'lockChat' : 'setupLock');
  };

  const renameChat = chat => {
    setOpenChatMenuId(null);
    const title = window.prompt('Rename chat', chat.title || 'New chat');
    if (title === null) return;
    const nextTitle = title.trim().slice(0, 80);
    if (!nextTitle) return;
    setChats(previous => previous.map(item => item.id === chat.id ? { ...item, title: nextTitle } : item));
    if (activeChatId === chat.id) setActiveChatTitle(nextTitle);
  };

  const copyShareLink = async () => {
    try {
      await copyToClipboard(shareUrl);
      setShareCopied(true);
    } catch {
      const field = document.getElementById('share-link');
      field?.focus();
      field?.select();
    }
  };

  const copyResponse = async message => {
    try {
      await copyToClipboard(message.text);
      setCopiedResponseId(message.id);
      window.setTimeout(() => setCopiedResponseId(current => current === message.id ? null : current), 2000);
    } catch { setError('Could not copy the response. Please select and copy it manually.'); }
  };

  const installApp = async () => {
    if (appInstalled) return;
    if (!installPrompt) {
      const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
      setInstallStatus(appleMobile
        ? 'In Safari, tap Share, then Add to Home Screen.'
        : 'Use your browser menu and choose Install CodeSikho or Add to Home Screen.');
      return;
    }
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallStatus(choice.outcome === 'accepted' ? 'CodeSikho is installing.' : 'You can install CodeSikho later from your browser menu.');
      setInstallPrompt(null);
    } catch { setInstallStatus('Use your browser menu and choose Install CodeSikho or Add to Home Screen.'); }
  };

  const summarizeChat = async () => {
    if (!history.length || loading) return;
    setError('');
    setLoading(true);
    const prompt = 'Summarize the entire conversation so far for the student in 3–5 short bullet points. Include the key ideas and any important code fix. Keep it concise and use the current response language.';
    try {
      const text = await getAIResponse(prompt, lang, history, { fullHistory: true });
      const summary = { id: Date.now(), role: 'ai', text, time: ts(), isSummary: true };
      const nextMsgs = [...msgs, summary];
      setMsgs(nextMsgs);
      await saveCurrentChat(nextMsgs, history);
      setAnimateMessageId(summary.id);
    } catch {
      setError('Could not summarize this chat. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Send message ── */
  const send = async () => {
    if ((!input.trim() && !attachments.length) || loading) return;
    setError('');

    const pendingAttachments = attachments;
    const txt = input.trim() || 'Please summarize the attached file.';
    const userMsg  = { id: Date.now(), role:'user', text: txt, time: ts(), attachments: pendingAttachments.map(item => ({ name: item.file.name })) };
    const newMsgs  = [...msgs, userMsg];

    setMsgs(newMsgs);
    setInput('');
    setAttachments([]);
    if (taRef.current) taRef.current.style.height = 'auto';
    setLoading(true);

    try {
      const documents = await Promise.all(pendingAttachments.map(async item => ({
        name: item.file.name,
        data: bytesToBase64(new Uint8Array(await item.file.arrayBuffer())),
      })));
      const response = await getAIResponse(txt, lang, history, { documents });
      const res = typeof response === 'string' ? response : response.text;
      const documentContext = typeof response === 'string' ? '' : (response.documentContext || '');
      const finalUserMsg = documentContext ? { ...userMsg, documentContext } : userMsg;
      const newHist = [...history, { role:'user', content: documentContext ? `${txt}\n\n${documentContext}` : txt }];
      const aiMsg     = { id: Date.now(), role:'ai', text: res, time: ts() };
      const finalMsgs = [...msgs, finalUserMsg, aiMsg];
      const finalHist = [...newHist, { role:'assistant', content: res }];
      setMsgs(finalMsgs);
      setHistory(finalHist);
      await saveCurrentChat(finalMsgs, finalHist);
      setAnimateMessageId(aiMsg.id);
    } catch (err) {
      setMsgs(msgs);
      setInput(txt);
      setAttachments(pendingAttachments);
      if (taRef.current) taRef.current.style.height = 'auto';
      setError(err.message?.includes('GOOGLE_API_KEY')
        ? 'The AI service is not configured. Add a server API key and restart the app.'
        : (err.message || 'Could not get a reply. Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  const onKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  /* ── Derived ── */
  const curLang   = languages.find(l => l.code === lang) || languages[0];
  const welcomeCopy = welcomeCopyByLanguage[lang] || welcomeCopyByLanguage.en;
  const pinnedChats = chats.filter(chat => !chat.locked && chat.pinned);
  const recentChats = chats.filter(chat => !chat.locked && !chat.pinned);
  const normalizedSearch = chatSearch.trim().toLocaleLowerCase();
  const matchesChatSearch = chat => `${chat.title || ''} ${(chat.messages || []).map(message => message.text || '').join(' ')}`.toLocaleLowerCase().includes(normalizedSearch);
  const filteredPinnedChats = normalizedSearch ? pinnedChats.filter(matchesChatSearch) : pinnedChats;
  const filteredRecentChats = normalizedSearch ? recentChats.filter(matchesChatSearch) : recentChats;
  const filteredUnlockedChats = normalizedSearch
    ? unlockedChats.filter(chat => `${chat.title || ''} ${(chat.messages || []).map(message => message.text || '').join(' ')}`.toLocaleLowerCase().includes(normalizedSearch))
    : unlockedChats;
  const lockedChatCount = chats.filter(chat => chat.locked && chat.encrypted).length;
  const chatPalette = paletteFor(chatBackground);
  const chatStyle = {
    '--chat-text': chatPalette.text,
    '--chat-muted': chatPalette.muted,
    '--chat-accent': chatPalette.accent,
    '--chat-accent-soft': chatPalette.accentSoft,
    '--chat-user-bg': chatPalette.user,
    '--chat-border': chatPalette.border,
  };
  const inputLeft = MAX_INPUT - input.length;
  const nearLimit = inputLeft <= 80;

  return (
    <div className={`root ${dark ? 'dark' : 'light'}`} style={chatStyle}>

      {isMobile && sidebar && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setSidebar(false)}/>}

      {/* ══ SIDEBAR ══ */}
      <aside className={`aside ${sidebar ? 'open' : 'closed'}`}>
        <div className="aside-head">
          <div className="logo-row">
            <div className="logo-gem"><Logo size={28}/></div>
            {sidebar && <span className="logo-name">CodeSikho</span>}
          </div>
          <div className="aside-head-actions">
            {sidebar && <button className={`icon-btn ${chatSearchOpen ? 'selected' : ''}`} onClick={() => { setChatSearchOpen(open => !open); setChatSearch(''); }} title="Search chats" aria-label="Search chats" aria-expanded={chatSearchOpen}><SearchIcon/></button>}
          </div>
        </div>

        {sidebar && (
          <>
            {chatSearchOpen && <label className="chat-search"><SearchIcon/><input autoFocus value={chatSearch} onChange={event => setChatSearch(event.target.value)} placeholder="Search chats" aria-label="Search chats"/><button type="button" onClick={() => { setChatSearch(''); setChatSearchOpen(false); }} aria-label="Close chat search">×</button></label>}
            <div className="aside-scroll">
              <button className="new-btn" onClick={newChat}>
                <PlusIcon/> New chat
              </button>

              <section className="locked-folder" aria-label="Locked chats">
                <button className={`locked-folder-trigger ${lockedFolderOpen ? 'active' : ''}`} onClick={openLockedFolder} aria-expanded={lockedFolderOpen}>
                  <LockIcon locked/><span>Locked chats</span><span className="locked-count">{lockedChatCount}</span>
                </button>
                {lockedFolderOpen && (
                  <div className="locked-folder-list">
                    {filteredUnlockedChats.length ? filteredUnlockedChats.map(chat => (
                      <div key={chat.id} className="hist-item-row">
                        <button className={`hist-item ${activeLockedId === chat.id ? 'active' : ''}`} onClick={() => loadLockedChat(chat)}>
                          <LockIcon locked/><span className="hist-title">{chat.title}</span>
                        </button>
                        <div className="chat-menu-wrap">
                          <button type="button" className="hist-menu-trigger" onClick={event => { event.stopPropagation(); setOpenChatMenuId(id => id === chat.id ? null : chat.id); }} title="Chat options" aria-label={`Options for ${chat.title}`} aria-expanded={openChatMenuId === chat.id}><MoreIcon/></button>
                          {openChatMenuId === chat.id && <div className="chat-options-menu" role="menu" aria-label={`${chat.title} options`}>
                            <button type="button" role="menuitem" onClick={() => { setOpenChatMenuId(null); void shareChat(chat); }}><ShareIcon/>Share</button>
                            <button type="button" role="menuitem" onClick={() => void renameLockedChat(chat)}><span className="chat-menu-rename-icon">Aa</span>Rename chat</button>
                            <button type="button" role="menuitem" onClick={event => void moveLockedChatToRecent(event, chat)}><ChatIcon/>Unlock chat</button>
                            <button type="button" role="menuitem" className="danger" onClick={event => { setOpenChatMenuId(null); deleteLockedChat(event, chat.id); }}><TrashIcon/>Delete</button>
                          </div>}
                        </div>
                      </div>
                    )) : <p className="saved-empty">{normalizedSearch ? 'No locked chats match your search.' : 'Locked chats will appear here.'}</p>}
                    <button className="folder-close" onClick={openLockedFolder}>Lock folder</button>
                  </div>
                )}
              </section>

              {filteredPinnedChats.length > 0 && <>
                <p className="aside-label">Pinned chats</p>
                {filteredPinnedChats.map(chat => {
                  const savedAnswers = (chat.messages || []).filter(message => message.role === 'ai' && message.bookmarked);
                  const savedOpen = expandedSavedChats.has(chat.id);
                  return <div key={chat.id} className="chat-tree-item">
                    <div className="hist-item-row">
                      <button className={`hist-item ${activeChatId === chat.id ? 'active' : ''}`} onClick={() => loadChat(chat)}>
                        <ChatIcon/><span className="hist-title">{chat.title}</span>
                      </button>
                      <div className="chat-menu-wrap">
                        <button type="button" className="hist-menu-trigger" onClick={event => { event.stopPropagation(); setOpenChatMenuId(id => id === chat.id ? null : chat.id); }} title="Chat options" aria-label={`Options for ${chat.title}`} aria-expanded={openChatMenuId === chat.id}><MoreIcon/></button>
                        {openChatMenuId === chat.id && <div className="chat-options-menu" role="menu" aria-label={`${chat.title} options`}>
                          <button type="button" role="menuitem" onClick={() => { setOpenChatMenuId(null); void shareChat(chat); }}><ShareIcon/>Share</button>
                          <button type="button" role="menuitem" onClick={() => renameChat(chat)}><span className="chat-menu-rename-icon">Aa</span>Rename chat</button>
                          <button type="button" role="menuitem" onClick={() => togglePinnedChat(chat)}><BookmarkIcon filled/>Unpin chat</button>
                          <button type="button" role="menuitem" onClick={() => void lockChat(chat)}><LockIcon/>Lock chat</button>
                          <button type="button" role="menuitem" className="danger" onClick={event => { setOpenChatMenuId(null); deleteChat(event, chat.id); }}><TrashIcon/>Delete</button>
                        </div>}
                      </div>
                    </div>
                    {savedAnswers.length > 0 && activeChatId === chat.id && <div className="saved-tree">
                      <button className="saved-tree-trigger" onClick={() => toggleSavedAnswers(chat.id)} aria-expanded={savedOpen}>
                        <ChevronIcon/><BookmarkIcon filled/><span>Saved answers</span><span className="saved-count">{savedAnswers.length}</span>
                      </button>
                      {savedOpen && <div className="saved-tree-children">{savedAnswers.map(message => (
                        <button key={message.id} className="saved-answer" onClick={() => openSavedAnswer(chat, message.id)} title={message.text.replace(/\s+/g, ' ')}>
                          <span>{message.text.replace(/\s+/g, ' ').slice(0, 62)}{message.text.length > 62 ? '…' : ''}</span>
                        </button>
                      ))}</div>}
                    </div>}
                  </div>;
                })}
              </>}

              {filteredRecentChats.length > 0 ? (
                <>
                  <p className="aside-label">Recent chats</p>
                  {filteredRecentChats.map(chat => {
                    const savedAnswers = (chat.messages || []).filter(message => message.role === 'ai' && message.bookmarked);
                    const savedOpen = expandedSavedChats.has(chat.id);
                    return (
                    <div key={chat.id} className="chat-tree-item">
                      <div className="hist-item-row">
                        <button className={`hist-item ${activeChatId === chat.id ? 'active' : ''}`} onClick={() => loadChat(chat)}>
                          <ChatIcon/><span className="hist-title">{chat.title}</span>
                        </button>
                        <div className="chat-menu-wrap">
                          <button type="button" className="hist-menu-trigger" onClick={event => { event.stopPropagation(); setOpenChatMenuId(id => id === chat.id ? null : chat.id); }} title="Chat options" aria-label={`Options for ${chat.title}`} aria-expanded={openChatMenuId === chat.id}><MoreIcon/></button>
                          {openChatMenuId === chat.id && <div className="chat-options-menu" role="menu" aria-label={`${chat.title} options`}>
                            <button type="button" role="menuitem" onClick={() => { setOpenChatMenuId(null); void shareChat(chat); }}><ShareIcon/>Share</button>
                            <button type="button" role="menuitem" onClick={() => renameChat(chat)}><span className="chat-menu-rename-icon">Aa</span>Rename chat</button>
                            <button type="button" role="menuitem" onClick={() => togglePinnedChat(chat)}><BookmarkIcon filled/>Pin chat</button>
                            <button type="button" role="menuitem" onClick={() => void lockChat(chat)}><LockIcon/>Lock chat</button>
                            <button type="button" role="menuitem" className="danger" onClick={event => { setOpenChatMenuId(null); deleteChat(event, chat.id); }}><TrashIcon/>Delete</button>
                          </div>}
                        </div>
                      </div>
                      {savedAnswers.length > 0 && activeChatId === chat.id && <div className="saved-tree">
                        <button className="saved-tree-trigger" onClick={() => toggleSavedAnswers(chat.id)} aria-expanded={savedOpen}>
                          <ChevronIcon/><BookmarkIcon filled/><span>Saved answers</span><span className="saved-count">{savedAnswers.length}</span>
                        </button>
                        {savedOpen && <div className="saved-tree-children">{savedAnswers.map(message => (
                          <button key={message.id} className="saved-answer" onClick={() => openSavedAnswer(chat, message.id)} title={message.text.replace(/\s+/g, ' ')}>
                            <span>{message.text.replace(/\s+/g, ' ').slice(0, 62)}{message.text.length > 62 ? '…' : ''}</span>
                          </button>
                        ))}</div>}
                      </div>}
                    </div>
                    );
                  })}
                </>
              ) : (
                <div className="hist-empty"><p>{normalizedSearch ? 'No chats match your search.' : 'Your conversations will appear here'}</p></div>
              )}
            </div>

            <div className="aside-foot">
              <div className="aside-foot-actions">
                {/* Stop click propagation so the outside-click handler doesn't immediately close it */}
                <button type="button" className="aside-foot-action lang-selector" aria-expanded={langOpen} aria-haspopup="listbox" onClick={e => { e.stopPropagation(); setLangOpen(p => !p); }} title={`Change language · ${curLang.name}`} aria-label={`Change response language, currently ${curLang.name}`}>
                  <LanguageIcon/><span>Language</span><span className="footer-language-value">{curLang.nativeName}</span>
                </button>
                <button type="button" className="aside-foot-action" onClick={() => setSettingsOpen(true)} title="Settings" aria-label="Open settings"><SettingsIcon/><span>Settings</span></button>
              </div>

              {langOpen && (
                <div className="lang-menu" role="listbox" aria-label="Response language" onClick={e => e.stopPropagation()}>
                  {languages.map(l => (
                    <button key={l.code} role="option" aria-selected={lang === l.code} className={`lang-opt ${lang === l.code ? 'sel' : ''}`}
                      onClick={() => { setLang(l.code); setLangOpen(false); }}>
                      <span className="lang-code-badge">{l.shortCode}</span>
                      <span className="lang-option-name">{l.nativeName}<small>{l.name}</small></span>
                      {lang === l.code && <span className="lang-check">✓</span>}
                    </button>
                  ))}
                </div>
              )}

            </div>
          </>
        )}
      </aside>

      {/* ══ MAIN ══ */}
      <main className="main">

        {/* Workspace header */}
        <header className="topbar">
          {(!sidebar || !isMobile) && (
            <button className="icon-btn" onClick={() => setSidebar(open => !open)} aria-label={sidebar ? 'Close sidebar' : 'Open sidebar'} title={sidebar ? 'Close sidebar' : 'Open sidebar'}><MenuIcon/></button>
          )}
          <div className="tb-center">
            <div className="model-chip">
              <span className="model-mark"><Logo size={20}/></span>
              <span>CodeSikho</span>
              <span className="model-sub">{curLang.name}</span>
            </div>
          </div>
          <div className="tb-right">
            {msgs.length > 0 && (
              <div className="chat-actions">
                <button className="chat-action share-icon-action" onClick={shareChat} aria-label="Share this chat" title="Share this chat"><ShareIcon/></button>
                <button className="chat-action summary-icon-action" onClick={summarizeChat} disabled={loading} aria-label={loading ? 'Summarizing chat' : 'Summarize this chat'} title={loading ? 'Summarizing chat' : 'Summarize this chat'}>{loading ? <Spinner/> : <SummaryIcon/>}</button>
              </div>
            )}
          </div>
        </header>

        {/* ══ HOME STATE ══ */}
        {msgs.length === 0 && (
          <div className="home">
            <div className="home-body">
              <div className="home-kicker"><span className="home-mark"><Logo size={21}/></span> {welcomeCopy.eyebrow}</div>
              <h1 className="home-title">{welcomeCopy.title}</h1>
              <p className="home-sub">{welcomeCopy.description}</p>
              {error && <div className="error-banner home-error"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
            </div>

            <div className="composer home-composer">
                <AttachmentTray items={attachments} onRemove={removeAttachment}/>
                <div className="composer-box">
                  <label className={`attach-button ${loading ? 'disabled' : ''}`} title="Attach up to 3 PDF, Word, text, Markdown, or CSV files">
                    <PaperclipIcon/>
                    <input ref={fileInputRef} className="attachment-input" type="file" accept=".pdf,.doc,.docx,.txt,.md,.csv" multiple disabled={loading} onChange={onFilesSelected} aria-label="Attach PDF, Word, text, Markdown, or CSV files"/>
                  </label>
                  <textarea
                    ref={taRef}
                    value={input}
                    onChange={e => { setInput(e.target.value.slice(0, MAX_INPUT)); resize(); }}
                    onKeyPress={onKey}
                    placeholder={welcomeCopy.placeholder}
                    aria-label={welcomeCopy.placeholder}
                    rows={1}
                    disabled={loading}
                    autoFocus
                  />
                  <button className={`mic-btn ${listening ? 'active' : ''}`} onClick={toggleVoice} title={listening ? 'Stop voice input' : 'Start voice input'} aria-label={listening ? 'Stop voice input' : 'Start voice input'} aria-pressed={listening}>
                    {listening ? <StopIcon/> : <MicIcon/>}
                  </button>
                  <button className={`send ${(input.trim() || attachments.length) && !loading ? 'on' : ''}`} onClick={send}
                    disabled={(!input.trim() && !attachments.length) || loading} aria-label="Send message">
                    {loading ? <Spinner/> : <SendIcon/>}
                  </button>
                </div>
                {nearLimit && <div className="composer-footer">
                    <span className={`char-count ${inputLeft <= 20 ? 'char-warn' : ''}`}>
                      {inputLeft}
                    </span>
                </div>}
            </div>
          </div>
        )}

        {/* ══ CHAT STATE ══ */}
        {msgs.length > 0 && (
          <>
            <div className="feed">
              {msgs.map((m, idx) => (
                <div key={m.id} className={`row ${m.role}`}
                  style={{ animationDelay:`${Math.min(idx * .04, .2)}s` }}>

                  {m.role === 'ai' && (
                    <div className="av">
                      <div className="av-ai"><LogoAvatar size={24}/></div>
                      <button className={`bookmark-btn ${m.bookmarked ? 'saved' : ''}`} onClick={() => toggleBookmark(m.id)} aria-label={m.bookmarked ? 'Remove saved answer' : 'Save answer'} aria-pressed={Boolean(m.bookmarked)} title={m.bookmarked ? 'Remove saved answer' : 'Save answer'}>
                        <BookmarkIcon filled={Boolean(m.bookmarked)}/>
                      </button>
                    </div>
                  )}

                  <div className="bubble-wrap" ref={element => { if (m.role === 'ai') messageRefs.current[m.id] = element; }}>
                    {m.role === 'ai' && (
                      <div className="bubble-meta">
                        <span className="bubble-who">{m.isSummary ? 'Chat summary' : 'CodeSikho'}</span>
                        <span className="bubble-time">{m.time}</span>
                        <button type="button" className="response-copy" onClick={() => copyResponse(m)} aria-label={copiedResponseId === m.id ? 'Response copied' : 'Copy response'} title={copiedResponseId === m.id ? 'Copied' : 'Copy response'}>
                          {copiedResponseId === m.id ? <><CheckIcon/><span>Copied</span></> : <><CopyIcon/><span>Copy</span></>}
                        </button>
                      </div>
                    )}
                    <div className={`bubble ${m.role}`}>
                      {m.role === 'user' && m.attachments?.length > 0 && <div className="message-file-list">{m.attachments.map(file => <span key={file.name} className="message-file"><DocumentIcon/><span>{file.name}</span></span>)}</div>}
                      {m.role === 'ai' && m.id === animateMessageId
                        ? <TypingProse text={m.text} onComplete={() => setAnimateMessageId(current => current === m.id ? null : current)}/>
                        : <Prose text={m.text} isUser={m.role === 'user'}/>}
                      {m.role === 'user' && <span className="user-time">{m.time}</span>}
                    </div>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {loading && (
                <div className="row ai">
                  <div className="av"><div className="av-ai"><LogoAvatar size={24}/></div></div>
                  <div className="bubble-wrap">
                    <div className="bubble-meta"><span className="bubble-who">CodeSikho</span></div>
                    <div className="bubble ai"><div className="typing" role="status" aria-live="polite"><span/><span/><span/><span className="sr-only">CodeSikho is preparing a reply</span></div></div>
                  </div>
                </div>
              )}

              <div ref={endRef}/>
            </div>

            {/* Error banner */}
            {error && (
              <div className="error-banner">
                <span>{error}</span>
                <button onClick={() => setError('')} aria-label="Dismiss error">×</button>
              </div>
            )}

            {/* Composer */}
            <div className="composer chat-composer">
              <AttachmentTray items={attachments} onRemove={removeAttachment}/>
              <div className="composer-box">
                  <label className={`attach-button ${loading ? 'disabled' : ''}`} title="Attach up to 3 PDF, Word, text, Markdown, or CSV files">
                    <PaperclipIcon/>
                    <input ref={fileInputRef} className="attachment-input" type="file" accept=".pdf,.doc,.docx,.txt,.md,.csv" multiple disabled={loading} onChange={onFilesSelected} aria-label="Attach PDF, Word, text, Markdown, or CSV files"/>
                  </label>
                  <textarea
                  ref={taRef}
                  value={input}
                  onChange={e => { setInput(e.target.value.slice(0, MAX_INPUT)); resize(); }}
                  onKeyPress={onKey}
                    placeholder={welcomeCopy.placeholder}
                    aria-label={welcomeCopy.placeholder}
                  rows={1}
                  disabled={loading}
                />
                <button className={`mic-btn ${listening ? 'active' : ''}`} onClick={toggleVoice} title={listening ? 'Stop voice input' : 'Start voice input'} aria-label={listening ? 'Stop voice input' : 'Start voice input'} aria-pressed={listening}>
                  {listening ? <StopIcon/> : <MicIcon/>}
                </button>
                <button className={`send ${(input.trim() || attachments.length) && !loading ? 'on' : ''}`} onClick={send}
                  disabled={(!input.trim() && !attachments.length) || loading} aria-label="Send message">
                  {loading ? <Spinner/> : <SendIcon/>}
                </button>
              </div>
              {nearLimit && <div className="composer-footer">
                  <span className={`char-count ${inputLeft <= 20 ? 'char-warn' : ''}`}>
                    {inputLeft}
                  </span>
              </div>}
            </div>
          </>
        )}
      </main>

      {settingsOpen && (
        <div className="share-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false); }}>
          <section className="share-dialog settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <div className="share-dialog-head">
              <div><h2 id="settings-title">Chat settings</h2><p>Make your study space feel like yours.</p></div>
              <button className="icon-btn" onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button>
            </div>

            <section className="settings-section" aria-labelledby="theme-title">
              <h3 id="theme-title">Appearance</h3>
              <p>Choose light, dark, or follow your device setting.</p>
              <div className="theme-options" role="group" aria-label="Choose appearance">
                <button type="button" className={`theme-option ${themeMode === 'system' ? 'selected' : ''}`} onClick={() => setThemeMode('system')} aria-pressed={themeMode === 'system'}><SystemIcon/><span>System</span></button>
                <button type="button" className={`theme-option ${themeMode === 'light' ? 'selected' : ''}`} onClick={() => setThemeMode('light')} aria-pressed={themeMode === 'light'}><SunIcon/><span>Light</span></button>
                <button type="button" className={`theme-option ${themeMode === 'dark' ? 'selected' : ''}`} onClick={() => setThemeMode('dark')} aria-pressed={themeMode === 'dark'}><MoonIcon/><span>Dark</span></button>
              </div>
            </section>

            <section className="settings-section" aria-labelledby="background-title">
              <h3 id="background-title">Chat colors</h3>
              <p>The page follows light or dark mode. Your color choice stays on message bubbles and accents.</p>
              <div className="appearance-grid" role="group" aria-label="Choose chat colors">
                {chatBackgrounds.map(palette => (
                  <button key={palette.name} className={`appearance-option ${chatBackground === palette.background ? 'selected' : ''}`} onClick={() => setChatBackground(palette.background)} aria-pressed={chatBackground === palette.background}>
                    <span className="appearance-swatch" style={{ backgroundColor: palette.background, borderColor: palette.border }}><span style={{ backgroundColor: palette.accent }}/></span>
                    <span>{palette.name}</span>
                  </button>
                ))}
              </div>
              <label className="custom-color-row">
                <span>Custom color</span>
                <input type="color" value={validHexColor(chatBackground) ? chatBackground : DEFAULT_CHAT_BACKGROUND} onChange={event => setChatBackground(event.target.value)} aria-label="Choose a custom chat background color"/>
              </label>
            </section>

            <section className="settings-section lock-settings" aria-labelledby="lock-title">
              <div><h3 id="lock-title">Lock this chat</h3><p>{locked ? 'This chat stays encrypted in Locked chats. After opening the folder with your PIN, you can use it normally.' : 'A 4-digit PIN encrypts this chat and moves it into the Locked chats folder.'}</p></div>
              <button type="button" className={`lock-switch ${locked ? 'on' : ''}`} role="switch" aria-checked={locked} disabled={!msgs.length} onClick={requestChatLockChange} aria-label={locked ? 'Unlock this chat' : 'Lock this chat'}>
                <span/>
              </button>
            </section>
            {pinMetadata && <section className="settings-section pin-settings" aria-labelledby="pin-settings-title">
              <div><h3 id="pin-settings-title">Locked chat PIN</h3><p>Change the 4-digit PIN used to open your Locked chats folder.</p></div>
              <button type="button" className="pin-change-btn" onClick={() => beginPinEntry('changePin')}>Change PIN</button>
            </section>}
            {!msgs.length && <p className="settings-footnote">Open a chat before locking it.</p>}

            <section className="settings-section" aria-labelledby="install-title">
              <h3 id="install-title">Use CodeSikho like an app</h3>
              <p>Install it on this device for quick access from your home screen or desktop.</p>
              <button type="button" className="settings-link-button" onClick={installApp} disabled={appInstalled}>
                <InstallIcon/><span>{appInstalled ? 'Already installed' : 'Install CodeSikho'}</span>
              </button>
              {installStatus && <p className="settings-status" role="status">{installStatus}</p>}
            </section>

            <section className="settings-section" aria-labelledby="report-title">
              <h3 id="report-title">Report a problem</h3>
              <p>Share the issue without including your chats or personal data.</p>
              <div className="settings-report-actions">
                <a className="settings-link-button" href="https://github.com/itzMANAV07/codesikho/issues/new?title=Problem%20report" target="_blank" rel="noopener noreferrer"><span>Report on GitHub</span></a>
                <a className="settings-link-button" href="mailto:myself.manav24@gmail.com?subject=CodeSikho%20problem%20report&body=Describe%20the%20problem%20and%20the%20steps%20to%20reproduce%20it.%20Please%20remove%20any%20private%20information%20before%20sending."><span>Email</span></a>
              </div>
            </section>
          </section>
        </div>
      )}

      {pinDialogMode && (
        <div className="share-backdrop pin-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !pinBusy) { setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setPinError(''); } }}>
          <form className="share-dialog pin-dialog" onSubmit={submitPin} role="dialog" aria-modal="true" aria-labelledby="pin-title">
            <div className="share-dialog-head">
              <div>
                <h2 id="pin-title">{pinDialogMode === 'setupLock' ? 'Set a PIN' : pinDialogMode === 'openFolder' ? 'Open Locked chats' : pinDialogMode === 'unlockChat' ? 'Unlock chat' : pinDialogMode === 'changePin' ? 'Change PIN' : pinDialogMode === 'forgotPinConfirm' ? 'Reset your PIN' : 'Confirm your PIN'}</h2>
                <p>{pinDialogMode === 'setupLock' ? 'Choose 4 digits. This PIN encrypts locked chats on this device.' : pinDialogMode === 'changePin' ? 'Enter your current PIN, then choose a new one.' : pinDialogMode === 'forgotPinConfirm' ? 'A PIN cannot be recovered on this device.' : 'Enter your PIN to continue.'}</p>
              </div>
              <button type="button" className="icon-btn" disabled={pinBusy} onClick={() => { setPinDialogMode(''); setPinEntry(''); setPinConfirm(''); setNewPinEntry(''); setForgotPinConfirmed(false); setPinError(''); }} aria-label="Close PIN dialog">×</button>
            </div>
            {pinDialogMode === 'forgotPinConfirm' ? <>
              <p className="pin-reset-warning">Locked chats are encrypted with your PIN. Without it, they cannot be recovered. Resetting deletes every locked chat on this device. Your recent chats will stay.</p>
              <label className="pin-reset-confirm"><input type="checkbox" checked={forgotPinConfirmed} onChange={event => setForgotPinConfirmed(event.target.checked)}/><span>I understand that my locked chats will be permanently deleted.</span></label>
            </> : <>
              <label className="share-field-label" htmlFor="chat-pin-0">{pinDialogMode === 'changePin' ? 'Current PIN' : pinDialogMode === 'setupLock' ? 'New PIN' : 'PIN'}</label>
              <PinCodeInput id="chat-pin" label={pinDialogMode === 'changePin' ? 'Current PIN' : pinDialogMode === 'setupLock' ? 'New PIN' : 'PIN'} value={pinEntry} onChange={setPinEntry} autoFocus autoComplete={pinDialogMode === 'setupLock' ? 'new-password' : pinDialogMode === 'changePin' ? 'current-password' : 'one-time-code'} required/>
              {(pinDialogMode === 'setupLock' || pinDialogMode === 'changePin') && <>
                {pinDialogMode === 'changePin' && <>
                  <label className="share-field-label pin-confirm-label" htmlFor="chat-pin-new-0">New PIN</label>
                  <PinCodeInput id="chat-pin-new" label="New PIN" value={newPinEntry} onChange={setNewPinEntry} autoComplete="new-password" required/>
                </>}
                <label className="share-field-label pin-confirm-label" htmlFor="chat-pin-confirm-0">Confirm {pinDialogMode === 'changePin' ? 'new ' : ''}PIN</label>
                <PinCodeInput id="chat-pin-confirm" label={`Confirm ${pinDialogMode === 'changePin' ? 'new ' : ''}PIN`} value={pinConfirm} onChange={setPinConfirm} autoComplete="new-password" required/>
                <p className="pin-warning">If you forget this PIN, locked chats cannot be recovered. Your PIN is not uploaded.</p>
              </>}
              {pinMetadata && ['openFolder', 'unlockChat', 'changePin'].includes(pinDialogMode) && <button type="button" className="pin-forgot-btn" onClick={() => { setPinDialogMode('forgotPinConfirm'); setPinEntry(''); setNewPinEntry(''); setPinConfirm(''); setPinError(''); }}>Forgot PIN?</button>}
            </>}
            {pinError && <p className="pin-error" role="alert">{pinError}</p>}
            <button className="share-copy-btn" type="submit" disabled={pinBusy || (pinDialogMode === 'forgotPinConfirm' && !forgotPinConfirmed)}>{pinBusy ? 'Checking…' : pinDialogMode === 'setupLock' || pinDialogMode === 'lockChat' ? 'Lock and move chat' : pinDialogMode === 'openFolder' ? 'Open folder' : pinDialogMode === 'changePin' ? 'Change PIN' : pinDialogMode === 'forgotPinConfirm' ? 'Delete locked chats and reset PIN' : 'Unlock and move to Recent chats'}</button>
          </form>
        </div>
      )}

      {shareOpen && (
        <div className="share-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShareOpen(false); }}>
          <section className="share-dialog" role="dialog" aria-modal="true" aria-labelledby="share-title">
            <div className="share-dialog-head">
              <div><h2 id="share-title">Share this chat</h2><p>Anyone with this link can view the conversation.</p></div>
              <button className="icon-btn" onClick={() => setShareOpen(false)} aria-label="Close share dialog">×</button>
            </div>
            <label className="share-field-label" htmlFor="share-link">Chat link</label>
            <input id="share-link" className="share-link-input" value={shareUrl} readOnly onFocus={event => event.target.select()}/>
            <button className="share-copy-btn" onClick={copyShareLink}>{shareCopied ? <><CheckIcon/> Copied</> : <><CopyIcon/> Copy link</>}</button>
          </section>
        </div>
      )}
    </div>
  );
}
