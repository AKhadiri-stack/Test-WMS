-- Retour arrière de la migration 25 : retire la surcharge à trois paramètres.
-- La fonction d'origine gatl_s_correction(text, text) n'est pas modifiée par la migration 25
-- et reste donc intacte : il suffit de supprimer la nouvelle surcharge.
drop function if exists public.gatl_s_correction(text, text, integer);
