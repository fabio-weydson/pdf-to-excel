import { supabase } from '../supabase';

export interface UploadResult {
  filePath: string;
  error?: Error;
}

export const storageService = {
  /**
   * Uploads a file to Supabase storage
   * @param file The file to upload
   * @param bucket The storage bucket name
   * @returns An object containing the filePath or an error
   */
  async uploadFile(file: File, bucket: string = 'bank-statements'): Promise<UploadResult> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `uploads/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file);

      if (uploadError) {
        return { filePath: '', error: new Error(uploadError.message) };
      }

      return { filePath };
    } catch (err: any) {
      return { filePath: '', error: err instanceof Error ? err : new Error(err.message || 'Unknown upload error') };
    }
  }
};
