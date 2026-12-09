import React, { useRef, useState } from 'react';
import { Upload, Trash2 } from 'lucide-react';
import { AvatarBox } from './AvatarBox';

const MAX_DIM = 256;

const compressImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Could not read selected image.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });

export const PhotoUploadField = ({
  value,
  onChange,
  name = '',
  label = 'Profile Photo (optional)',
}) => {
  const inputRef = useRef(null);
  const [uploadError, setUploadError] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Please select a PNG, JPEG, or WebP photo.');
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      if (compressed.length > 340000) {
        setUploadError('Image is too large even after compression. Try a smaller photo.');
        return;
      }
      onChange(compressed);
    } catch (err) {
      setUploadError(err.message || 'Failed to load image.');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '10px 12px',
        borderRadius: 'var(--radius-md)',
        border: '1.5px solid var(--border)',
        backgroundColor: 'var(--bg-band)',
        flexWrap: 'wrap',
      }}
    >
      <AvatarBox src={value} name={name} size={54} />

      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
          {label}
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6 }}>
          {value ? 'Custom photo active. Remove to restore two-letter monogram.' : 'Showing first + last initials until a photo is uploaded.'}
        </div>
        {uploadError && (
          <div style={{ fontSize: 11.5, color: 'var(--danger)', fontWeight: 600, marginBottom: 4 }}>
            {uploadError}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn btn-secondary btn-sm"
          >
            <Upload size={13} />
            <span>{value ? 'Change Photo' : 'Upload Photo'}</span>
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                setUploadError(null);
                onChange('');
              }}
              className="btn btn-secondary btn-sm"
              style={{ color: 'var(--danger)' }}
            >
              <Trash2 size={13} />
              <span>Remove</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
