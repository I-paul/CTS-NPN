import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { conversationApi } from '@/services/api/client';
import { type Conversation } from '../types';

export const useConversations = () => {
  return useQuery<Conversation[]>({
    queryKey: ['conversations'],
    queryFn: () => conversationApi.list().then((res: any) => res.conversations || []),
  });
};

export const useConversation = (id: string) => {
  return useQuery<Conversation>({
    queryKey: ['conversations', id],
    queryFn: () => conversationApi.get(id).then((res: any) => {
      if (res.conversation) {
        return {
          ...res.conversation,
          documentIds: res.documents?.map((d: any) => d.documentId) || [],
          messages: res.messages || []
        };
      }
      return res;
    }),
    enabled: !!id,
  });
};

export const useCreateConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: conversationApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useDeleteConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: conversationApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useAddDocumentToConversation = (conversationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: string) => conversationApi.addDocument(conversationId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useRemoveDocumentFromConversation = (conversationId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: string) => conversationApi.removeDocument(conversationId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};
