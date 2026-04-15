CREATE POLICY "Users can delete own views"
ON public.content_views
FOR DELETE
TO authenticated
USING (user_id = auth.uid());