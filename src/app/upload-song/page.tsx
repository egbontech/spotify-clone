'use client';

import { createClient } from '@supabase/supabase-js';
import { useState } from 'react';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function AdminUpload() {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [status, setStatus] = useState('');

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile || !title || !artist) {
      setStatus('Please fill all required fields');
      return;
    }

    setStatus('Uploading...');

    try {
      // Upload audio
      const audioPath = `songs/${Date.now()}_${audioFile.name}`;
      const { data: audioData, error: audioError } = await supabase.storage
        .from('songs')
        .upload(audioPath, audioFile);

      if (audioError) throw audioError;

      const audioUrl = supabase.storage.from('songs').getPublicUrl(audioPath).data.publicUrl;

      // Upload image (optional)
      let imageUrl = '';
      if (imageFile) {
        const imagePath = `covers/${Date.now()}_${imageFile.name}`;
        const { error: imageError } = await supabase.storage
          .from('songs')  // or separate 'covers' bucket
          .upload(imagePath, imageFile);
        if (imageError) throw imageError;
        imageUrl = supabase.storage.from('songs').getPublicUrl(imagePath).data.publicUrl;
      }

      // Save metadata to database
      const { error: dbError } = await supabase
        .from('songs')
        .insert({
          title,
          artist,
          audio_url: audioUrl,
          image_url: imageUrl || '',
        });

      if (dbError) throw dbError;

      setStatus('Song uploaded successfully! 🎉');
      // Reset form
      setTitle('');
      setArtist('');
      setAudioFile(null);
      setImageFile(null);
    } catch (err: any) {
      setStatus(`Error: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <h1 className="text-4xl font-bold mb-8">Admin - Upload Song</h1>
      <form onSubmit={handleUpload} className="max-w-lg space-y-6">
        <input
          type="text"
          placeholder="Song Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full p-3 bg-gray-800 rounded"
        />
        <input
          type="text"
          placeholder="Artist Name"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          required
          className="w-full p-3 bg-gray-800 rounded"
        />
        <input
          type="file"
          accept="audio/mp3,audio/*"
          onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
          required
          className="w-full p-3 bg-gray-800 rounded"
        />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          className="w-full p-3 bg-gray-800 rounded"
        />
        <button
          type="submit"
          className="w-full py-3 bg-green-600 hover:bg-green-700 rounded font-bold"
        >
          Upload Song
        </button>
      </form>
      {status && <p className="mt-6 text-xl">{status}</p>}
    </div>
  );
}
