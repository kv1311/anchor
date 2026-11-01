import React from 'react';
import { Attachment } from '../types';
import { X, Download, FileText, Calendar } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';

interface MediaLightboxProps {
  attachment: Attachment | null;
  onClose: () => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({ attachment, onClose }) => {
  if (!attachment) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in zoom-in-95 duration-75 ease-out">
      
      {/* Top Header Controls */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[#EDEDED] z-10">
        <div className="flex items-center gap-2 max-w-xl truncate bg-black/50 px-3 py-1.5 rounded-lg border border-white/20">
          <FileText className="w-4 h-4 text-[#D9D2C5]" />
          <span className="font-mono text-xs truncate">{attachment.originalFilename}</span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={resolveAssetUrl(attachment.url)}
            download={attachment.originalFilename}
            target="_blank"
            rel="noreferrer"
            className="p-2 bg-white/10 hover:bg-white/20 text-[#EDEDED] rounded-lg transition-colors flex items-center gap-1 font-sans text-xs"
            title="Download Original File"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Download</span>
          </a>

          <button
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 text-[#EDEDED] rounded-lg transition-colors"
            title="Close Lightbox"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Image Display */}
      <div className="max-w-4xl max-h-[85vh] flex items-center justify-center">
        <img
          src={resolveAssetUrl(attachment.url)}
          alt={attachment.originalFilename}
          className="max-w-full max-h-[80vh] object-contain rounded-lg border border-white/20 shadow-2xl"
        />
      </div>

      {/* Footer Info */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-[#EDEDED]/90 font-mono text-xs px-4 py-2 rounded-full border border-white/20 flex items-center gap-4">
        <span>File size: {(attachment.size / 1024 / 1024).toFixed(2)} MB</span>
        <span>•</span>
        <span>MIME: {attachment.mimeType}</span>
      </div>

    </div>
  );
};
