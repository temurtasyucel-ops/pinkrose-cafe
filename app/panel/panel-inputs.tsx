'use client';

import {useId, useState} from 'react';
import {ImagePlus} from 'lucide-react';

type PhotoField = 'image' | 'insideImage';
const maxUpload = 4 * 1024 * 1024;
const maxSource = 32 * 1024 * 1024;
const supported = ['image/jpeg', 'image/png', 'image/webp'];

export async function preparePanelPhoto(file: File): Promise<File> {
  if (!file.size) throw new Error('Seçtiğiniz dosya boş.');
  if (file.size > maxSource) throw new Error('32 MB veya daha küçük bir fotoğraf seçin.');
  if (supported.includes(file.type) && file.size <= maxUpload) return file;
  if (!file.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) {
    throw new Error('Bir fotoğraf dosyası seçin.');
  }

  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    try {
      await image.decode();
    } catch {
      throw new Error('Tarayıcı bu fotoğrafı açamadı. JPEG, PNG veya WebP olarak seçin.');
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', {alpha:false});
    if (!context) throw new Error('Fotoğraf hazırlanamadı. Daha küçük bir fotoğraf seçin.');
    for (const side of [2048, 1536, 1024]) {
      const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
      if (blob && supported.includes(blob.type) && blob.size <= maxUpload) {
        return new File([blob], 'urun-fotografi.jpg', {type:blob.type});
      }
    }
    throw new Error('Fotoğraf 4 MB sınırına indirilemedi. Daha küçük bir fotoğraf seçin.');
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function PanelPrice({label, value, onChange, minimum = 1, disabled}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  minimum?: number;
  disabled?: boolean;
}) {
  const [text, setText] = useState(() => String(value / 100).replace('.', ','));
  return (
    <label>{label}
      <input
        type="text"
        inputMode="decimal"
        required={minimum > 0}
        disabled={disabled}
        maxLength={10}
        value={text}
        onChange={e => {
          const input = e.currentTarget;
          const raw = input.value;
          setText(raw);
          const amount = Math.round(Number(raw.replace(',', '.')) * 100);
          const valid = /^\d+(?:[.,]\d{1,2})?$/.test(raw) && amount >= minimum && amount <= 10000000;
          input.setCustomValidity(raw && !valid ? 'En fazla iki ondalık basamakla geçerli bir TL tutarı girin.' : '');
          if (valid || (!raw && minimum === 0)) onChange(amount);
        }}
      />
    </label>
  );
}

function PhotoPicker({field, title, source, disabled, onPhoto}: {
  field: PhotoField;
  title: string;
  source?: string;
  disabled: boolean;
  onPhoto: (file: File, field: PhotoField) => Promise<void>;
}) {
  const statusId = useId();
  const [state, setState] = useState({message:'', error:false, pending:false});
  return (
    <div className="panel-photo-control">
      {source ? <img src={source} alt={title}/> : <span className="panel-photo-empty"><ImagePlus aria-hidden="true"/></span>}
      <div>
        <label className="panel-photo-picker">
          <strong>{title}</strong>
          <span>{state.pending ? 'Fotoğraf hazırlanıyor…' : source ? 'Fotoğrafı değiştir' : 'Fotoğraf seç'}</span>
          <input
            type="file"
            accept="image/*,.heic,.heif"
            aria-label={title + ' seç'}
            aria-describedby={statusId}
            disabled={disabled || state.pending}
            onChange={async e => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = '';
              if (!file) return;
              setState({message:'Fotoğraf hazırlanıyor ve yükleniyor…', error:false, pending:true});
              try {
                await onPhoto(file, field);
                setState({message:'Yüklendi. Ürünü kaydederek yayınlayın.', error:false, pending:false});
              } catch (error) {
                setState({message:(error as Error).message, error:true, pending:false});
              }
            }}
          />
        </label>
        <p id={statusId} className="panel-photo-message" role={state.error ? 'alert' : 'status'}>{state.message}</p>
      </div>
    </div>
  );
}

export function ProductPhotos({image, insideImage, disabled, onPhoto}: {
  image?: string;
  insideImage?: string;
  disabled: boolean;
  onPhoto: (file: File, field: PhotoField) => Promise<void>;
}) {
  return (
    <section className="panel-photos" aria-label="Ürün fotoğrafları">
      <h3>Ürün fotoğrafları</h3>
      <PhotoPicker field="image" title="Ana fotoğraf" source={image} disabled={disabled} onPhoto={onPhoto}/>
      <PhotoPicker field="insideImage" title="İkinci fotoğraf" source={insideImage} disabled={disabled} onPhoto={onPhoto}/>
    </section>
  );
}
