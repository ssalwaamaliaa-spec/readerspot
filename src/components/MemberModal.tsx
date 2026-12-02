import React, { useEffect, useState } from 'react';
import { Check, Plus, UserCheck, X } from 'lucide-react';
import type { Member, MemberAvatarConfig } from '../shared/types';
import {
  AVATAR_ACCESSORIES,
  AVATAR_ANIMALS,
  AVATAR_BGS,
  VectorAvatar,
} from './VectorAvatar';

interface MemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  activeMember: Member | null;
  onSelectMember: (member: Member) => void;
  onRegisterMember: (payload: {
    name: string;
    whatsapp: string;
    avatar: MemberAvatarConfig;
  }) => Promise<void>;
  onUpdateMember: (
    memberId: string,
    payload: { name: string; whatsapp: string; avatar: MemberAvatarConfig }
  ) => Promise<void>;
}

const DEFAULT_AVATAR: MemberAvatarConfig = {
  animal: 'cat',
  bg: 'coral',
  accessory: 'glasses',
};

export const MemberModal: React.FC<MemberModalProps> = ({
  isOpen,
  onClose,
  members,
  activeMember,
  onSelectMember,
  onRegisterMember,
  onUpdateMember,
}) => {
  const [mode, setMode] = useState<'register' | 'customize' | 'switch'>(
    activeMember ? 'customize' : 'register'
  );
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [avatar, setAvatar] = useState<MemberAvatarConfig>(DEFAULT_AVATAR);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (activeMember) {
      setMode('customize');
      setName(activeMember.name);
      setWhatsapp(activeMember.whatsapp);
      setAvatar(activeMember.avatar);
    } else {
      setMode('register');
      setName('');
      setWhatsapp('');
      setAvatar(DEFAULT_AVATAR);
    }
  }, [isOpen, activeMember]);

  if (!isOpen) return null;

  const switchMode = (next: 'register' | 'customize' | 'switch') => {
    setError(null);
    setMode(next);
    if (next === 'register') {
      setName('');
      setWhatsapp('');
      setAvatar(DEFAULT_AVATAR);
    } else if (next === 'customize' && activeMember) {
      setName(activeMember.name);
      setWhatsapp(activeMember.whatsapp);
      setAvatar(activeMember.avatar);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await onRegisterMember({ name, whatsapp, avatar });
      } else if (mode === 'customize' && activeMember) {
        await onUpdateMember(activeMember.id, { name, whatsapp, avatar });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div>
            <h2 id="member-modal-title" className="text-lg font-bold text-zinc-900">
              Keanggotaan readerspot
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Daftar praktis 10 detik dan pilih avatar vektor favoritmu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            aria-label="Tutup jendela anggota"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Daftar Baru
            </button>
            {activeMember && (
              <button
                type="button"
                onClick={() => switchMode('customize')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'customize'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Kustomisasi Avatar
              </button>
            )}
            <button
              type="button"
              onClick={() => switchMode('switch')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'switch'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Ganti Akun ({members.length})
            </button>
          </div>
        </div>

        {mode === 'switch' ? (
          <div className="p-6 space-y-3 max-h-[65vh] overflow-y-auto">
            {members.map((m) => {
              const isSelected = activeMember?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectMember(m);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/50'
                      : 'border-zinc-200 hover:border-zinc-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <VectorAvatar config={m.avatar} size={46} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">
                        {m.name}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums mt-0.5">
                        {m.memberCode} · +{m.whatsapp}
                      </p>
                    </div>
                  </div>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 shrink-0">
                      <UserCheck className="w-4 h-4" />
                      Aktif
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-zinc-500 shrink-0">
                      Pilih
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {/* Avatar Preview & Customization */}
            <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-zinc-200">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <VectorAvatar config={avatar} size={88} />
                <span className="text-xs font-medium text-zinc-500">
                  Pratinjau Avatar
                </span>
              </div>

              <div className="flex-1 w-full space-y-3">
                {/* Animal Picker */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Karakter Hewan
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {AVATAR_ANIMALS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, animal: item.id })}
                        className={`px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate ${
                          avatar.animal === item.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Background Pop Color + Accessory */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Warna Latar
                    </label>
                    <div className="flex items-center gap-2">
                      {AVATAR_BGS.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => setAvatar({ ...avatar, bg: color.id })}
                          title={color.label}
                          aria-label={`Warna ${color.label}`}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                            avatar.bg === color.id
                              ? 'ring-2 ring-offset-2 ring-zinc-900 scale-105'
                              : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: color.hex }}
                        >
                          {avatar.bg === color.id && (
                            <Check className="w-3.5 h-3.5 text-white" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Aksesori
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {AVATAR_ACCESSORIES.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() =>
                            setAvatar({ ...avatar, accessory: acc.id })
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                            avatar.accessory === acc.id
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold'
                              : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Simple 2-Field Form */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="member-name"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Nama Lengkap
                </label>
                <input
                  id="member-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Nadia Larasati"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label
                  htmlFor="member-wa"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Nomor WhatsApp (untuk Pengingat)
                </label>
                <input
                  id="member-wa"
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="081234567890"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                {submitting
                  ? 'Menyimpan...'
                  : mode === 'register'
                    ? 'Daftar & Aktifkan Profil'
                    : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
