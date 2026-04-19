import { useState } from 'react';
import { auctionCategories } from '../types';

type ListItemModalProps = {
  onClose: () => void;
};

type FormState = {
  itemName: string;
  category: string;
  description: string;
  estimatedValue: string;
  contactEmail: string;
  contactPhone: string;
};

const emptyForm: FormState = {
  itemName: '',
  category: '',
  description: '',
  estimatedValue: '',
  contactEmail: '',
  contactPhone: '',
};

export default function ListItemModal({ onClose }: ListItemModalProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
  };

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={handleBackdropClick}>
      <div className="sheet sheet--tall w-full max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.32em] text-muted">Submissions</p>
            <h2 className="mt-1 font-display text-3xl text-ink">List your item</h2>
          </div>
          <button
            type="button"
            className="button button--ghost"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Close
          </button>
        </div>

        <div className="px-6 py-6">
          {submitted ? (
            <div className="py-4">
              <div className="notice-panel">
                <div className="flex items-start gap-3">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="mt-0.5 shrink-0 text-success" aria-hidden="true">
                    <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M6.5 10.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div>
                    <p className="font-semibold text-ink">Submission received</p>
                    <p className="mt-2 text-sm leading-7">
                      Your submission has been sent to our team at{' '}
                      <strong>host@goldcoastauctions.com</strong>. We'll review your item and get back to you within 48 hours.
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="button button--secondary mt-6"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                {/* Item name */}
                <div className="col-span-full flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.24em] text-muted" htmlFor="item-name">
                    Item name
                  </label>
                  <input
                    id="item-name"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Kente cloth wall hanging, circa 1960s"
                    value={form.itemName}
                    onChange={handleChange('itemName')}
                    required
                  />
                </div>

                {/* Category */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.24em] text-muted" htmlFor="item-category">
                    Category
                  </label>
                  <select
                    id="item-category"
                    className="input-field"
                    value={form.category}
                    onChange={handleChange('category')}
                    required
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    {auctionCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Estimated value */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.24em] text-muted" htmlFor="item-value">
                    Estimated starting value (USD)
                  </label>
                  <input
                    id="item-value"
                    type="number"
                    className="input-field"
                    placeholder="e.g. 4500"
                    min="1"
                    value={form.estimatedValue}
                    onChange={handleChange('estimatedValue')}
                    required
                  />
                </div>

                {/* Description */}
                <div className="col-span-full flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.24em] text-muted" htmlFor="item-description">
                    Brief description
                  </label>
                  <textarea
                    id="item-description"
                    className="input-field min-h-[110px] resize-y"
                    placeholder="Provenance, condition, notable history, dimensions…"
                    value={form.description}
                    onChange={handleChange('description')}
                    required
                  />
                </div>

                {/* Contact email */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.24em] text-muted" htmlFor="item-email">
                    Contact email
                  </label>
                  <input
                    id="item-email"
                    type="email"
                    className="input-field"
                    placeholder="you@example.com"
                    value={form.contactEmail}
                    onChange={handleChange('contactEmail')}
                    required
                  />
                </div>

                {/* Contact phone */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.24em] text-muted" htmlFor="item-phone">
                    Contact phone
                  </label>
                  <input
                    id="item-phone"
                    type="tel"
                    className="input-field"
                    placeholder="+1 (212) 000-0000"
                    value={form.contactPhone}
                    onChange={handleChange('contactPhone')}
                  />
                  <p className="text-xs text-muted">Optional — speeds up our review.</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-line pt-5">
                <p className="text-xs leading-6 text-muted">
                  Sent to <strong className="text-ink">host@goldcoastauctions.com</strong> for review.
                </p>
                <button type="submit" className="button button--primary">
                  Submit item
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
