import { useRef, useState } from 'react';
import api from '../utils/api';
import Button from './Button';

const MediaUpload = ({ purpose = 'avatar', label = 'Upload media', onUploaded }) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const upload = async (file) => {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const signatureResponse = await api.post('/uploads/signature', {
        purpose,
        mimeType: file.type
      });
      const signature = signatureResponse.data;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', signature.apiKey);
      formData.append('timestamp', String(signature.timestamp));
      formData.append('signature', signature.signature);
      formData.append('folder', signature.folder);
      formData.append('public_id', signature.publicId.split('/').pop());
      formData.append('overwrite', 'false');

      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/auto/upload`, {
        method: 'POST',
        body: formData
      });
      if (!uploadResponse.ok) throw new Error('Upload rejected by media storage');
      const uploaded = await uploadResponse.json();
      const confirmed = await api.post('/uploads/confirm', {
        publicId: uploaded.public_id,
        resourceType: uploaded.resource_type,
        format: uploaded.format,
        bytes: uploaded.bytes,
        purpose,
        mimeType: uploaded.resource_type === 'image' ? file.type : 'application/pdf'
      });
      onUploaded?.({
        ...confirmed.data,
        secureUrl: uploaded.secure_url
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(event) => upload(event.target.files?.[0])}
      />
      <Button type="button" variant="secondary" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
        {uploading ? 'Uploading…' : label}
      </Button>
      {error && <p className="mt-2 text-xs text-[var(--color-danger)]" role="alert">{error}</p>}
    </div>
  );
};

export default MediaUpload;
