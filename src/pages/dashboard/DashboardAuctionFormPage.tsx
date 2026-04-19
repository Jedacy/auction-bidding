import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DashboardShell from '../../components/dashboard/DashboardShell';
import FormField from '../../components/forms/FormField';
import { useAuth } from '../../context/AuthContext';
import { getDefaultAuctionDraft, getHostAuction, saveAuction } from '../../lib/api';
import type { AuctionImageDraft, SaveAuctionInput } from '../../types';
import { auctionCategories } from '../../types';


export default function DashboardAuctionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const navigate = useNavigate();
  const defaults = useMemo(() => getDefaultAuctionDraft(), []);
  const [form, setForm] = useState(defaults);
  const [status, setStatus] = useState<SaveAuctionInput['status']>('draft');
  const [images, setImages] = useState<AuctionImageDraft[]>([]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;

    void (async () => {
      const auction = await getHostAuction(id);
      if (!auction) return;
      setForm({
        title: auction.title,
        category: auction.category,
        description: auction.description,
        startingPrice: auction.startingPrice,
        minIncrement: auction.minIncrement,
        startsAt: auction.startsAt.slice(0, 16),
        durationHours: Math.max(1, Math.round((new Date(auction.scheduledEndAt).getTime() - new Date(auction.startsAt).getTime()) / 36e5)),
        shippingNotes: auction.shippingNotes,
      });
      setStatus(auction.status);
      setImages(
        auction.images.map((image) => ({
          id: image.id,
          url: image.url,
          altText: image.altText,
          isCover: image.isCover,
          sortOrder: image.sortOrder,
        }))
      );
    })();
  }, [id]);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;

    const additions = Array.from(files).map((file, index) => ({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
      altText: form.title || `Auction image ${images.length + index + 1}`,
      isCover: images.length === 0 && index === 0,
      sortOrder: images.length + index,
    }));

    setImages((current) => [...current, ...additions]);
  };

  const reorderImage = (idToMove: string, direction: -1 | 1) => {
    setImages((current) => {
      const index = current.findIndex((image) => image.id === idToMove);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;

      const next = current.slice();
      const [moved] = next.splice(index, 1);
      next.splice(nextIndex, 0, moved);

      return next.map((image, order) => ({
        ...image,
        isCover: order === 0,
        sortOrder: order,
      }));
    });
  };

  const removeImage = (idToRemove: string) => {
    setImages((current) =>
      current
        .filter((image) => image.id !== idToRemove)
        .map((image, index) => ({
          ...image,
          isCover: index === 0,
          sortOrder: index,
        }))
    );
  };

  const submitAuction = async (nextStatus: SaveAuctionInput['status']) => {
    if (!profile) return;

    try {
      setSubmitting(true);
      const auction = await saveAuction(profile, {
        id,
        ...form,
        status: nextStatus,
        imageDrafts: images,
      });
      navigate(`/dashboard/auctions/${auction.id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save auction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      eyebrow={isEdit ? 'Edit lot' : 'Create lot'}
      title={isEdit ? 'Refine the room before it opens' : 'Compose a new live auction'}
      actions={
        <Link to="/dashboard" className="button button--ghost-light">
          Back to overview
        </Link>
      }
    >
      <div className="space-y-8">
        {/* Lot details */}
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 lg:p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-white/45">Lot details</p>
          <div className="mt-6 space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <FormField dark label="Item title">
                <input className="input-field input-field--dark" type="text" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
              </FormField>
              <FormField dark label="Category">
                <select
                  className="input-field input-field--dark"
                  value={form.category}
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as SaveAuctionInput['category'] }))}
                >
                  {auctionCategories.map((entry) => (
                    <option key={entry} value={entry} style={{ color: '#11131b', backgroundColor: '#ffffff' }}>
                      {entry}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField dark label="Description">
              <textarea className="input-field input-field--dark min-h-[180px]" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
            </FormField>

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              <FormField dark label="Starting price">
                <input className="input-field input-field--dark" type="number" value={form.startingPrice} onChange={(event) => setForm((current) => ({ ...current, startingPrice: Number(event.target.value) }))} />
              </FormField>
              <FormField dark label="Min increment">
                <input className="input-field input-field--dark" type="number" value={form.minIncrement} onChange={(event) => setForm((current) => ({ ...current, minIncrement: Number(event.target.value) }))} />
              </FormField>
              <FormField dark label="Start time">
                <input className="input-field input-field--dark" type="datetime-local" value={form.startsAt} onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))} />
              </FormField>
              <FormField dark label="Duration (hours)">
                <input className="input-field input-field--dark" type="number" min={1} value={form.durationHours} onChange={(event) => setForm((current) => ({ ...current, durationHours: Number(event.target.value) }))} />
              </FormField>
            </div>

            <FormField dark label="Shipping or collection notes">
              <textarea className="input-field input-field--dark min-h-[120px]" value={form.shippingNotes} onChange={(event) => setForm((current) => ({ ...current, shippingNotes: event.target.value }))} />
            </FormField>
          </div>
        </div>

        {/* Image sequence */}
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 lg:p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-white/45">Image sequence</p>
              <h2 className="mt-2 font-display text-3xl text-white">Upload and order lot imagery</h2>
            </div>
            <label className="button button--light cursor-pointer shrink-0">
              Add images
              <input className="hidden" multiple type="file" accept="image/*" onChange={(event) => void handleFiles(event.target.files)} />
            </label>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {images.map((image, index) => (
              <div key={image.id} className="flex flex-col gap-3 rounded-[1.4rem] border border-white/10 bg-white/5 p-3">
                <img src={image.url} alt={image.altText} className="h-40 w-full rounded-[1.1rem] object-cover" />
                <div className="min-w-0 flex-1 px-1">
                  <p className="truncate text-sm font-semibold text-white">{image.altText || `Image ${index + 1}`}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.22em] text-white/45">{index === 0 ? 'Cover image' : 'Gallery image'}</p>
                </div>
                <div className="flex gap-2 px-1">
                  <button type="button" className="button button--ghost-light flex-1 justify-center" onClick={() => reorderImage(image.id, -1)}>↑</button>
                  <button type="button" className="button button--ghost-light flex-1 justify-center" onClick={() => reorderImage(image.id, 1)}>↓</button>
                  <button type="button" className="button button--ghost-light flex-1 justify-center" onClick={() => removeImage(image.id)}>✕</button>
                </div>
              </div>
            ))}
            {!images.length ? (
              <div className="empty-state empty-state--dark col-span-full">
                Your gallery appears here. The first image becomes the cover automatically.
              </div>
            ) : null}
          </div>
        </div>

        {/* Save state */}
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 lg:p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-white/45">Save state</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="button button--ghost-light" disabled={submitting} onClick={() => void submitAuction('draft')}>
              Save draft
            </button>
            {isAdmin ? (
              <>
                <button type="button" className="button button--light" disabled={submitting} onClick={() => void submitAuction('scheduled')}>
                  Save &amp; schedule
                </button>
                <button type="button" className="button button--primary" disabled={submitting} onClick={() => void submitAuction('live')}>
                  Save &amp; go live
                </button>
              </>
            ) : (
              <button type="button" className="button button--light" disabled={submitting} onClick={() => void submitAuction('pending_approval')}>
                Submit for approval
              </button>
            )}
          </div>
          {!isAdmin ? (
            <p className="mt-3 text-xs text-white/45">Submissions are reviewed by an admin before going live.</p>
          ) : null}
          {message ? <div className="notice-panel notice-panel--dark mt-4">{message}</div> : null}
        </div>
      </div>
    </DashboardShell>
  );
}
