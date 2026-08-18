import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentApi } from '@/services/api/client';
import { type Document, type DocumentStatus } from '../types';

export const useDocuments = () => {
  return useQuery<Document[]>({
    queryKey: ['documents'],
    queryFn: () => documentApi.list().then((res: any) => res.documents || []),
  });
};

export const useDocumentStatus = (id: string, currentStatus?: DocumentStatus) => {
  return useQuery<{ status: DocumentStatus; error?: string }>({
    queryKey: ['documents', id, 'status'],
    queryFn: () => documentApi.getStatus(id),
    enabled: currentStatus === 'processing' || currentStatus === 'uploading',
    refetchInterval: (query) => {
      const state = query.state;
      const status = state?.data?.status;
      return (status === 'processing' || status === 'uploading') ? 3000 : false;
    },
  });
};

export const useUploadDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return documentApi.upload(formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
};

export const useDeleteDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: documentApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};
