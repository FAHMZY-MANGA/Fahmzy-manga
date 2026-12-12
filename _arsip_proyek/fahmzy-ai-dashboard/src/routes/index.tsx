import React, { useState } from 'react';
import { processAIPrompt, type AIResponse } from '../lib/server/ai';
import { analyzeCompany, type MarketAnalysisResult } from '../lib/server/market';
import {
  signInWithGoogleMock,
  signOutGoogle,
  getCurrentUser,
  type UserProfile,
} from '../lib/auth/client';
import { getAdminMonitoringData } from '../lib/auth/server';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  timestamp: string;
  response: AIResponse;
}

export default function FahmzyDashboard() {
  const [user, setUser] = useState<UserProfile | null>(() => getCurrentUser());
  const [activeTab, setActiveTab] = useState<'chat' | 'market' | 'admin'>('chat');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      timestamp: '23:00',
      response: {
        type: 'text',
        content:
          'Selamat datang di **Fahmzy AI Dashboard**! Gunakan chat bergaya WhatsApp ini untuk membuat gambar *Fahmzy Aesthetic* (`/img`), uji statistik SPSS (`/spss`), atau unduh MP4/MP3 (`/mp4`).',
      },
    },
  ]);

  // State Analisis Pasar
  const [marketResult, setMarketResult] = useState<MarketAnalysisResult>(() =>
    analyzeCompany({
      ticker: 'BBCA',
      companyName: 'Bank Central Asia Tbk',
      price: 10250,
      eps: 410,
      bookValuePerShare: 2150,
      netIncome: 48600,
      totalEquity: 242000,
      totalDebt: 18500,
      revenueGrowthPct: 11.4,
    })
  );

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;

    const now = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      timestamp: now,
      response: { type: 'text', content: input },
    };

    setMessages((prev) => [...prev, userMsg]);
    const currentPrompt = input;
    setInput('');

    const aiRes = await processAIPrompt(currentPrompt);
    const aiMsg: ChatMessage = {
      id: `ai-${Date.now() + 1}`,
      sender: 'ai',
      timestamp: now,
      response: aiRes,
    };

    setMessages((prev) => [...prev, aiMsg]);
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Browser Anda belum mendukung Web Speech API.');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition = new (SpeechRecognition as any)();
    recognition.lang = 'id-ID';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.start();
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Teks/kode berhasil disalin ke clipboard!');
  };

  const handleDownloadScript = (content: string, filename = 'fahmzy-output.txt') => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const adminTasks = getAdminMonitoringData();

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#1a120b',
        color: '#fef3c7',
        fontFamily: 'system-ui, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header Utama */}
      <header
        style={{
          backgroundColor: '#2c1e14',
          borderBottom: '1px solid #d97706',
          padding: '12px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.25rem', color: '#fbbf24' }}>
            FAHMZY AI DASHBOARD
          </h1>
          <small style={{ color: '#d97706' }}>
            Warm Dark Brown & Glowing Amber Edition
          </small>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {user ? (
            <>
              <span
                style={{
                  backgroundColor: '#451a03',
                  border: '1px solid #f59e0b',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '0.85rem',
                }}
              >
                🔥 Streak: {user.streakDays} Hari | {user.name}
              </span>
              <button
                onClick={() => {
                  signOutGoogle();
                  setUser(null);
                }}
                style={{
                  backgroundColor: '#78350f',
                  color: '#fff',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                Keluar
              </button>
            </>
          ) : (
            <button
              onClick={() => setUser(signInWithGoogleMock())}
              style={{
                backgroundColor: '#f59e0b',
                color: '#1a120b',
                fontWeight: 'bold',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Login dengan Google OAuth
            </button>
          )}
        </div>
      </header>

      {/* Navigasi Tab */}
      <nav
        style={{
          display: 'flex',
          gap: '8px',
          padding: '10px 20px',
          backgroundColor: '#23170f',
          borderBottom: '1px solid #451a03',
        }}
      >
        {(['chat', 'market', 'admin'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              backgroundColor: activeTab === tab ? '#d97706' : '#3b271a',
              color: activeTab === tab ? '#1a120b' : '#fde68a',
              fontWeight: 'bold',
              border: '1px solid #f59e0b',
              padding: '8px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              textTransform: 'uppercase',
            }}
          >
            {tab === 'chat'
              ? '💬 WhatsApp AI Chat'
              : tab === 'market'
              ? '📈 Analisis Pasar'
              : '🛡️ Admin & Tugas'}
          </button>
        ))}
      </nav>

      {/* Konten Tab */}
      <main style={{ flex: 1, padding: '20px', maxWidth: '960px', width: '100%', margin: '0 auto' }}>
        {activeTab === 'chat' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '72vh',
              backgroundColor: '#23170f',
              border: '1px solid #92400e',
              borderRadius: '12px',
              overflow: 'hidden',
            }}
          >
            {/* Daftar Pesan Bergaya WhatsApp */}
            <div
              style={{
                flex: 1,
                padding: '16px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                    backgroundColor: msg.sender === 'user' ? '#78350f' : '#3b271a',
                    border: '1px solid #d97706',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    maxWidth: '78%',
                  }}
                >
                  <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                    {msg.response.content}
                  </div>

                  {/* Hasil Gambar Pollinations Fahmzy Style */}
                  {msg.response.imageUrl && (
                    <div style={{ marginTop: '10px' }}>
                      <img
                        src={msg.response.imageUrl}
                        alt="Fahmzy AI Generated"
                        style={{
                          width: '100%',
                          maxWidth: '360px',
                          borderRadius: '8px',
                          border: '2px solid #fbbf24',
                        }}
                      />
                    </div>
                  )}

                  {/* Tabel Hasil Statistik SPSS */}
                  {msg.response.spssData && (
                    <div
                      style={{
                        marginTop: '10px',
                        backgroundColor: '#1a120b',
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1px solid #f59e0b',
                        fontSize: '0.9rem',
                      }}
                    >
                      <div>N (Sampel): {msg.response.spssData.n}</div>
                      <div>Mean (Rata-rata): {msg.response.spssData.mean}</div>
                      <div>Median: {msg.response.spssData.median}</div>
                      <div>Std. Deviation: {msg.response.spssData.stdDev}</div>
                      <div>Variance: {msg.response.spssData.variance}</div>
                      <div>
                        Min / Max: {msg.response.spssData.min} / {msg.response.spssData.max}
                      </div>
                    </div>
                  )}

                  {/* Tombol Salin & Unduh Script */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '8px',
                      paddingTop: '6px',
                      borderTop: '1px solid rgba(251, 191, 36, 0.2)',
                      fontSize: '0.75rem',
                      color: '#fcd34d',
                    }}
                  >
                    <span>{msg.timestamp}</span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleCopyText(msg.response.content)}
                        style={{
                          background: 'transparent',
                          color: '#fbbf24',
                          border: '1px solid #fbbf24',
                          borderRadius: '4px',
                          padding: '2px 6px',
                          cursor: 'pointer',
                        }}
                      >
                        Salin
                      </button>
                      <button
                        onClick={() => handleDownloadScript(msg.response.content)}
                        style={{
                          background: 'transparent',
                          color: '#fbbf24',
                          border: '1px solid #fbbf24',
                          borderRadius: '4px',
                          padding: '2px 6px',
                          cursor: 'pointer',
                        }}
                      >
                        Unduh
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Input Chat + Tombol Mikrofon */}
            <form
              onSubmit={handleSend}
              style={{
                display: 'flex',
                gap: '8px',
                padding: '12px',
                backgroundColor: '#2c1e14',
                borderTop: '1px solid #92400e',
              }}
            >
              <button
                type="button"
                onClick={handleVoiceInput}
                style={{
                  backgroundColor: isListening ? '#dc2626' : '#451a03',
                  color: '#fbbf24',
                  border: '1px solid #f59e0b',
                  borderRadius: '8px',
                  padding: '0 14px',
                  cursor: 'pointer',
                }}
                title="Input Suara (Mikrofon)"
              >
                🎤
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ketik pesan, /img [objek], /spss [angka], atau /mp4 [link]..."
                style={{
                  flex: 1,
                  backgroundColor: '#1a120b',
                  color: '#fef3c7',
                  border: '1px solid #d97706',
                  borderRadius: '8px',
                  padding: '10px 14px',
                }}
              />
              <button
                type="submit"
                style={{
                  backgroundColor: '#f59e0b',
                  color: '#1a120b',
                  fontWeight: 'bold',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 18px',
                  cursor: 'pointer',
                }}
              >
                Kirim
              </button>
            </form>
          </div>
        )}

        {activeTab === 'market' && (
          <div
            style={{
              backgroundColor: '#23170f',
              border: '1px solid #d97706',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h2 style={{ marginTop: 0, color: '#fbbf24' }}>
              Analisis Fundamental Saham ({marketResult.ticker})
            </h2>
            <p style={{ lineHeight: 1.6 }}>{marketResult.educationalSummary}</p>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '16px' }}>
              <div style={{ background: '#3b271a', padding: '12px 16px', borderRadius: '8px' }}>
                <strong>PER:</strong> {marketResult.metrics.per}x
              </div>
              <div style={{ background: '#3b271a', padding: '12px 16px', borderRadius: '8px' }}>
                <strong>PBV:</strong> {marketResult.metrics.pbv}x
              </div>
              <div style={{ background: '#3b271a', padding: '12px 16px', borderRadius: '8px' }}>
                <strong>ROE:</strong> {marketResult.metrics.roe}%
              </div>
              <div style={{ background: '#3b271a', padding: '12px 16px', borderRadius: '8px' }}>
                <strong>Status:</strong> {marketResult.valuationStatus}
              </div>
            </div>
            <button
              onClick={() =>
                setMarketResult(
                  analyzeCompany({
                    ticker: 'BMRI',
                    companyName: 'Bank Mandiri (Persero) Tbk',
                    price: 6850,
                    eps: 590,
                    bookValuePerShare: 2800,
                    netIncome: 55100,
                    totalEquity: 261000,
                    totalDebt: 21000,
                    revenueGrowthPct: 14.2,
                  })
                )
              }
              style={{
                marginTop: '16px',
                backgroundColor: '#d97706',
                color: '#1a120b',
                fontWeight: 'bold',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Simulasikan Emiten Lain (BMRI)
            </button>
          </div>
        )}

        {activeTab === 'admin' && (
          <div
            style={{
              backgroundColor: '#23170f',
              border: '1px solid #d97706',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h2 style={{ marginTop: 0, color: '#fbbf24' }}>
              Admin Monitoring Center - Tugas & Streak
            </h2>
            {adminTasks.map((t) => (
              <div
                key={t.id}
                style={{
                  backgroundColor: '#3b271a',
                  border: '1px solid #92400e',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  marginBottom: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong>{t.studentName}</strong> — {t.subject}
                  <div style={{ fontSize: '0.9rem', color: '#fde68a' }}>{t.taskTitle}</div>
                  <small style={{ color: '#d97706' }}>{t.updatedAt}</small>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div>🔥 {t.streak} Hari</div>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      color: t.status === 'Completed' ? '#4ade80' : '#fbbf24',
                    }}
                  >
                    {t.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}