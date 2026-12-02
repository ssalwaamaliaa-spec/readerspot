import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FastForward,
  MessageCircle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { Book, Loan, Member, WhatsAppNotification } from '../shared/types';
import { VectorAvatar } from './VectorAvatar';

interface CirculationAndWaViewProps {
  books: Book[];
  members: Member[];
  loans: Loan[];
  notifications: WhatsAppNotification[];
  fineRatePerDay: number;
  onSimulateDays: (loanId: string, days: number) => Promise<void>;
  onPayFine: (loanId: string) => Promise<void>;
  onReturnQr: (ticketQr: string) => Promise<void>;
  onCheckReminders: () => Promise<void>;
}

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getEffectiveStatus(loan: Loan): {
  label: string;
  tone: 'neutral' | 'warning' | 'danger' | 'success';
} {
  if (loan.status === 'returned') {
    return { label: 'Dikembalikan', tone: 'success' };
  }
  if (loan.fineAmount > 0) {
    return { label: 'Terlambat (Denda Aktif)', tone: 'danger' };
  }
  const effectiveNow =
    Date.now() + loan.simulatedDaysOffset * 24 * 60 * 60 * 1000;
  const hoursLeft =
    (new Date(loan.dueAt).getTime() - effectiveNow) / (60 * 60 * 1000);
  if (hoursLeft <= 24) {
    return { label: 'Jatuh Tempo Segera', tone: 'warning' };
  }
  return {
    label:
      loan.type === 'read_onsite' ? 'Sedang Dibaca di Tempat' : 'Aktif Dipinjam',
    tone: 'neutral',
  };
}

export const CirculationAndWaView: React.FC<CirculationAndWaViewProps> = ({
  books,
  members,
  loans,
  notifications,
  fineRatePerDay,
  onSimulateDays,
  onPayFine,
  onReturnQr,
  onCheckReminders,
}) => {
  const [filter, setFilter] = useState<'active' | 'all' | 'fines'>('active');
  const [busyLoanId, setBusyLoanId] = useState<string | null>(null);
  const [checkingWa, setCheckingWa] = useState(false);

  const filteredLoans = loans.filter((loan) => {
    if (filter === 'active') return loan.status === 'active';
    if (filter === 'fines') return loan.fineAmount > 0;
    return true;
  });

  const totalUnpaidFines = loans
    .filter((l) => l.fineAmount > 0 && !l.finePaid)
    .reduce((sum, l) => sum + l.fineAmount, 0);

  const activeCount = loans.filter((l) => l.status === 'active').length;
  const onsiteCount = loans.filter(
    (l) => l.status === 'active' && l.type === 'read_onsite'
  ).length;

  const handleAction = async (loanId: string, fn: () => Promise<void>) => {
    setBusyLoanId(loanId);
    try {
      await fn();
    } finally {
      setBusyLoanId(null);
    }
  };

  const handleSweep = async () => {
    setCheckingWa(true);
    try {
      await onCheckReminders();
    } finally {
      setCheckingWa(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header & KPI Strip */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">
            Sirkulasi, Denda Otomatis & Pengingat WhatsApp
          </h2>
          <p className="text-sm text-zinc-600 mt-1">
            Pantau peminjaman bawa pulang, sesi baca di tempat secara real-time, perhitungan denda otomatis ({formatRupiah(fineRatePerDay)}/hari), dan pesan WhatsApp otomatis.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Transaksi Aktif</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-zinc-900 mt-1">
              {activeCount}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Sedang Baca di Tempat</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
              {onsiteCount}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Denda Belum Lunas</p>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                totalUnpaidFines > 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {formatRupiah(totalUnpaidFines)}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Pesan WhatsApp Terkirim</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
              {notifications.length}
            </p>
          </div>
        </div>
      </div>

      {/* Loans Table Section */}
      <section className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-zinc-200">
          <h3 className="text-base font-bold text-zinc-900">
            Daftar Peminjaman & Denda Keterlambatan
          </h3>

          <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('active')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === 'active'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Aktif ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('fines')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === 'fines'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Ada Denda
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Semua Riwayat
            </button>
          </div>
        </div>

        {filteredLoans.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">
            Belum ada transaksi untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-[#FAF9F6] text-xs font-semibold text-zinc-500">
                  <th className="py-3 px-6">Pemustaka</th>
                  <th className="py-3 px-4">Buku & Tiket QR</th>
                  <th className="py-3 px-4">Tipe & Tenggat</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Denda</th>
                  <th className="py-3 px-6 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-sm">
                {filteredLoans.map((loan) => {
                  const book = books.find((b) => b.id === loan.bookId);
                  const member = members.find((m) => m.id === loan.memberId);
                  const status = getEffectiveStatus(loan);
                  const isBusy = busyLoanId === loan.id;

                  return (
                    <tr key={loan.id} className="hover:bg-zinc-50/70">
                      <td className="py-3.5 px-6">
                        {member ? (
                          <div className="flex items-center gap-2.5">
                            <VectorAvatar config={member.avatar} size={32} />
                            <div>
                              <p className="font-semibold text-zinc-900">
                                {member.name}
                              </p>
                              <p className="text-xs font-mono text-zinc-500 tabular-nums">
                                +{member.whatsapp}
                              </p>
                            </div>
                          </div>
                        ) : (
                          'Anggota'
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-zinc-900">
                          {book?.title ?? loan.bookId}
                        </p>
                        <p className="text-xs font-mono text-zinc-500 tabular-nums">
                          {loan.ticketQr}
                          {loan.simulatedDaysOffset > 0 &&
                            ` · Uji +${loan.simulatedDaysOffset} hari`}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-zinc-800 font-medium">
                          {loan.type === 'read_onsite'
                            ? 'Baca di Tempat'
                            : 'Bawa Pulang'}
                        </p>
                        <p className="text-xs text-zinc-500 tabular-nums">
                          Batas: {formatDate(loan.dueAt)}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            status.tone === 'danger'
                              ? 'text-red-600'
                              : status.tone === 'warning'
                                ? 'text-amber-600'
                                : status.tone === 'success'
                                  ? 'text-emerald-600'
                                  : 'text-indigo-600'
                          }`}
                        >
                          {status.tone === 'danger' && (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {status.tone === 'warning' && (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {status.tone === 'success' && (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {status.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        <span
                          className={`font-semibold ${
                            loan.fineAmount > 0 && !loan.finePaid
                              ? 'text-red-600'
                              : 'text-zinc-700'
                          }`}
                        >
                          {formatRupiah(loan.fineAmount)}
                        </span>
                        {loan.fineAmount > 0 && (
                          <p className="text-[11px] font-sans text-zinc-500">
                            {loan.finePaid ? 'Lunas' : 'Belum lunas'}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {loan.status === 'active' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleAction(loan.id, () =>
                                    onSimulateDays(loan.id, 3)
                                  )
                                }
                                title="Uji simulasi keterlambatan +3 hari untuk melihat denda & pengingat WA"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap"
                              >
                                <FastForward className="w-3.5 h-3.5" />
                                +3 Hari
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleAction(loan.id, () =>
                                    onReturnQr(loan.ticketQr)
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Kembalikan
                              </button>
                            </>
                          )}
                          {loan.fineAmount > 0 && !loan.finePaid && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleAction(loan.id, () => onPayFine(loan.id))
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#FF6B4A] hover:bg-[#f05836] rounded-lg transition-colors whitespace-nowrap"
                            >
                              Lunasi Denda
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Automated WhatsApp Reminder Feed */}
      <section className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900">
                Notifikasi Pengingat Pengembalian WhatsApp Otomatis
              </h3>
              <p className="text-xs text-zinc-500">
                Sistem otomatis membuat & mengirim pesan pengingat H-1 jatuh tempo dan pemberitahuan denda keterlambatan
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={checkingWa}
            onClick={handleSweep}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-900 bg-emerald-100 hover:bg-emerald-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingWa ? 'animate-spin' : ''}`} />
            {checkingWa ? 'Memeriksa...' : 'Periksa Pengingat Sekarang'}
          </button>
        </div>

        <div className="divide-y divide-zinc-200">
          {notifications.map((notif) => {
            const triggerLabel =
              notif.triggerType === 'due_soon_h1'
                ? 'Pengingat Jatuh Tempo'
                : notif.triggerType === 'overdue_fine'
                  ? 'Peringatan Denda Terlambat'
                  : notif.triggerType === 'return_receipt'
                    ? 'Bukti Pengembalian'
                    : 'Konfirmasi Pinjam QR';

            const waLink = `https://wa.me/${notif.whatsappNumber}?text=${encodeURIComponent(
              notif.message
            )}`;

            return (
              <div
                key={notif.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span
                      className={`font-semibold ${
                        notif.triggerType === 'overdue_fine'
                          ? 'text-red-600'
                          : notif.triggerType === 'due_soon_h1'
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}
                    >
                      {triggerLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-zinc-900">
                      {notif.memberName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      +{notif.whatsappNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(notif.createdAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-800 leading-relaxed bg-[#FAF9F6] border border-zinc-200 rounded-xl px-4 py-2.5">
                    {notif.message}
                  </p>
                </div>

                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Kirim via WhatsApp
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
