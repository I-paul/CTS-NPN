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

export const useRenameConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string, title: string }) => conversationApi.rename(id, title),
    onSuccess: (_, variables) => {
      const { id, title } = variables;
      // Update list
      queryClient.setQueryData<Conversation[]>(['conversations'], old => 
        old?.map(c => c.id === id ? { ...c, title } : c)
      );
      // Update detail
      queryClient.setQueryData<Conversation>(['conversations', id], old => 
        old ? { ...old, title } : old
      );
      // Invalidate to ensure consistency, but the UI should have already updated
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
