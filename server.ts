import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getSimilarBookRecommendations } from './server/geminiService';
import {
  createQrLoan,
  getSnapshot,
  payLoanFine,
  registerMember,
  registerSseClient,
  returnQrLoan,
  simulateLoanDays,
  triggerReminderSweep,
  unregisterSseClient,
  updateMemberProfile,
} from './server/libraryStore';
import type { LoanType, MemberAvatarConfig } from './src/shared/types';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & Snapshot
  app.get('/api/snapshot', (_req, res) => {
    res.json(getSnapshot());
  });

  // Real-time Server-Sent Events stream
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    registerSseClient(res);

    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unregisterSseClient(res);
    });
  });

  // Simple Member Registration
  app.post('/api/members', (req, res) => {
    try {
      const { name, whatsapp, avatar } = req.body as {
        name?: string;
        whatsapp?: string;
        avatar?: MemberAvatarConfig;
      };
      if (!name || !whatsapp || !avatar) {
        return res
          .status(400)
          .json({ error: 'Nama, nomor WhatsApp, dan avatar wajib diisi.' });
      }
      const member = registerMember({ name, whatsapp, avatar });
      return res.status(201).json({ member });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mendaftarkan anggota.';
      return res.status(400).json({ error: msg });
    }
  });

  // Customize Member Profile / Avatar
  app.patch('/api/members/:id/avatar', (req, res) => {
    try {
      const { name, whatsapp, avatar } = req.body as {
        name?: string;
        whatsapp?: string;
        avatar?: MemberAvatarConfig;
      };
      const member = updateMemberProfile(req.params.id, { name, whatsapp, avatar });
      return res.json({ member });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui profil.';
      return res.status(400).json({ error: msg });
    }
  });

  // QR Borrow or Read On-Site
  app.post('/api/loans', (req, res) => {
    try {
      const { bookIdentifier, memberId, type } = req.body as {
        bookIdentifier?: string;
        memberId?: string;
        type?: LoanType;
      };
      if (!bookIdentifier || !memberId || (type !== 'read_onsite' && type !== 'take_home')) {
        return res
          .status(400)
          .json({ error: 'Data peminjaman QR tidak lengkap.' });
      }
      const result = createQrLoan({ bookIdentifier, memberId, type });
      return res.status(201).json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Peminjaman gagal.';
      return res.status(400).json({ error: msg });
    }
  });

  // QR Return Book
  app.post('/api/loans/return', (req, res) => {
    try {
      const { ticketOrBookQr, memberId } = req.body as {
        ticketOrBookQr?: string;
        memberId?: string;
      };
      if (!ticketOrBookQr) {
        return res.status(400).json({ error: 'Kode QR buku atau tiket wajib diisi.' });
      }
      const result = returnQrLoan({ ticketOrBookQr, memberId });
      return res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pengembalian gagal.';
      return res.status(400).json({ error: msg });
    }
  });

  // Simulate elapsed days on an active loan (demonstrates auto-fines & WA reminders)
  app.post('/api/loans/:id/simulate-days', (req, res) => {
    try {
      const days = Number(req.body?.days ?? 1);
      if (!Number.isFinite(days) || days < 1 || days > 30) {
        return res.status(400).json({ error: 'Jumlah hari simulasi harus 1–30.' });
      }
      const loan = simulateLoanDays(req.params.id, days);
      return res.json({ loan });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Simulasi gagal.';
      return res.status(400).json({ error: msg });
    }
  });

  // Pay Late Fine
  app.post('/api/loans/:id/pay-fine', (req, res) => {
    try {
      const loan = payLoanFine(req.params.id);
      return res.json({ loan });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pelunasan denda gagal.';
      return res.status(400).json({ error: msg });
    }
  });

  // Trigger Automated WhatsApp Reminder Sweep
  app.post('/api/notifications/check-reminders', (_req, res) => {
    const created = triggerReminderSweep();
    return res.json({ createdCount: created.length, created });
  });

  // AI Similar Book Recommendation
  app.post('/api/recommendations/ai', async (req, res) => {
    try {
      const { bookId } = req.body as { bookId?: string };
      const snapshot = getSnapshot();
      const sourceBook = snapshot.books.find((b) => b.id === bookId);
      if (!sourceBook) {
        return res.status(404).json({ error: 'Buku sumber tidak ditemukan.' });
      }
      const recommendation = await getSimilarBookRecommendations(
        sourceBook,
        snapshot.books
      );
      return res.json(recommendation);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memanggil layanan AI.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      return res.status(status).json({ error: message });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`readerspot server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start readerspot server:', err);
  process.exit(1);
});
