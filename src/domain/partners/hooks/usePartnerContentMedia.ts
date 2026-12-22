import { useCallback, useState } from 'react';
import { useUI } from '../../../shared/stores/useUIStore';
import { getImageUploadErrorMessage, uploadImageUseCase } from '../../media';
import type { PartnerContentEditorState } from '../types/partnerContent';

export interface UsePartnerContentMediaProps {
  isEditing: PartnerContentEditorState | null;
  setIsEditing: (item: PartnerContentEditorState | null) => void;
  activeTab: 'items' | 'events' | 'reports';
  setIsUploading?: (val: boolean) => void;
}

export function usePartnerContentMedia({
  isEditing,
  setIsEditing,
  activeTab,
  setIsUploading,
}: UsePartnerContentMediaProps) {
  const { showToast } = useUI();
  const [localUploading, setLocalUploading] = useState(false);

  const setUploadingState = useCallback(
    (uploading: boolean) => {
      setLocalUploading(uploading);
      if (setIsUploading) {
        setIsUploading(uploading);
      }
    },
    [setIsUploading]
  );

  const handleImageUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0 || !isEditing) return;

      const currentImages = isEditing.images || [];
      const filesArray = Array.from(files);
      const filesToUpload = filesArray.slice(0, 5 - currentImages.length);

      setUploadingState(true);
      try {
        const folderName = activeTab === 'items' ? 'guia_local' : 'agenda_eventos';
        const uploadPromises = filesToUpload.map((file: File) =>
          uploadImageUseCase(file, folderName)
        );
        const uploadedUrls = await Promise.all(uploadPromises);

        const newImages = [...currentImages, ...uploadedUrls];
        setIsEditing({
          ...isEditing,
          images: newImages,
          image: isEditing.image || uploadedUrls[0] || '',
        });
      } catch (error: unknown) {
        showToast(getImageUploadErrorMessage(error), 'error');
      } finally {
        setUploadingState(false);
        e.target.value = '';
      }
    },
    [isEditing, setIsEditing, activeTab, setUploadingState, showToast]
  );

  return {
    isUploading: localUploading,
    handleImageUpload,
  };
}
