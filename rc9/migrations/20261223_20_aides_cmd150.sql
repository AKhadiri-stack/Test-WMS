-- RC9 lot 6 · migration 20 : aides méthodologiques sur la série CMD150
-- Ajoute une aide courte aux questions du scénario Numéria qui n'en avaient pas.
-- Ces aides rappellent une méthode ; aucune ne donne de résultat, de corrigé ni de barème.
-- Idempotente : chaque mise à jour est refusée si la question porte déjà une aide.
-- Barèmes, énoncés, documents et corrigés sont inchangés.
-- Retour arrière : rc9/migrations/retour-arriere/annuler-20-aides-cmd150.sql

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,1,help}', '"Une contrainte se transmet si un autre service doit agir en conséquence : délai, lieu, horaire, conditionnement."'::jsonb)
 where id = 'CMD150-01' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and not (content#>'{steps,0,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,1,help}', '"Suis le chemin de la marchandise : on ne peut pas expédier ce qui n''a pas encore été acheté ni reçu."'::jsonb)
 where id = 'CMD150-01' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q4'
   and not (content#>'{steps,1,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Objet court et daté, rappel de la demande, ce que tu confirmes, ce qui reste à confirmer."'::jsonb)
 where id = 'CMD150-01' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q5'
   and not (content#>'{steps,2,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Chaque prestation se facture à l''unité prévue au contrat : repère la ligne du tarif avant de multiplier."'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Le supplément d''urgence s''applique au prix du transport, pas au total du devis."'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q2'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,1,help}', '"Additionne les prestations et le transport, avant toute TVA."'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q3'
   and not (content#>'{steps,1,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,2,help}', '"La TVA se calcule sur le total hors taxes."'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q4'
   and not (content#>'{steps,1,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Plus la demande est urgente, plus la validité est courte : un prix de transport ne tient pas longtemps."'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q6'
   and not (content#>'{steps,2,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,1,help}', '"Annonce le montant, la validité et ce que le client doit faire pour accepter."'::jsonb)
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,2,questions,1,id}' = 'q7'
   and not (content#>'{steps,2,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Le stock disponible retire du stock physique ce qui est bloqué en qualité et ce qui est réservé à une autre commande."'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,1,help}', '"Besoin net = ce qu''il faut servir − ce dont tu disposes déjà."'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and not (content#>'{steps,0,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,2,help}', '"Ordivia ne vend que par cartons complets : s''il reste un reste, il faut un carton de plus."'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,0,questions,2,id}' = 'q3'
   and not (content#>'{steps,0,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Multiplie la quantité réellement commandée, pas le besoin net."'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q5'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,2,help}', '"Compare le montant hors taxes de la commande au seuil annoncé dans les conditions."'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q7'
   and not (content#>'{steps,1,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Indique la référence, la quantité, le délai attendu et le lieu de livraison."'::jsonb)
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q8'
   and not (content#>'{steps,2,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Le nombre de cartons figure sur le bon de livraison, pas le nombre d''ordinateurs."'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,1,help}', '"Compare les cartons annoncés sur le bon de livraison et ceux réellement comptés au quai."'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and not (content#>'{steps,0,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,2,help}', '"Ne compte que les ordinateurs des cartons effectivement déchargés."'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,0,questions,2,id}' = 'q3'
   and not (content#>'{steps,0,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Un carton ouvert devant le conducteur dont les emballages sont mouillés ne peut pas entrer en stock disponible."'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q4'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,2,help}', '"Pense à ce qui ne sera plus possible une fois le camion reparti."'::jsonb)
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q6'
   and not (content#>'{steps,1,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Compare les dimensions du carton à celles de la palette, en essayant les deux sens de pose."'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,2,help}', '"Une palette entamée reste une palette."'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,0,questions,2,id}' = 'q3'
   and not (content#>'{steps,0,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,3,help}', '"N''oublie pas la masse de la palette elle-même."'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,0,questions,3,id}' = 'q4'
   and not (content#>'{steps,0,questions,3}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Les règles portent sur la vitesse, la hauteur de fourches, la visibilité et les piétons."'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q5'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,1,help}', '"Vérifie la charge maximale de l''emplacement avant d''y envoyer la palette."'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q6'
   and not (content#>'{steps,1,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,1,help}', '"Les produits bloqués ne sont pas disponibles tant que le litige n''est pas tranché."'::jsonb)
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,2,questions,1,id}' = 'q8'
   and not (content#>'{steps,2,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Tu ne peux préparer que ce que le stock disponible permet, pas ce que la commande demande."'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Le dernier carton peut être incomplet."'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q3'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,1,help}', '"Une palette entamée compte pour une palette."'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q4'
   and not (content#>'{steps,1,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,2,help}', '"Additionne les ordinateurs emballés, les cartons vides et les palettes."'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q5'
   and not (content#>'{steps,1,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Annonce ce qui part, ce qui ne part pas, et quand le reste arrivera."'::jsonb)
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q6'
   and not (content#>'{steps,2,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Vérifie d''abord ce qui doit entrer : la masse et le nombre de palettes."'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,1,help}', '"Un critère de capacité et un critère de coût ou de délai suffisent."'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and not (content#>'{steps,0,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Remonte depuis l''heure de livraison en ajoutant le temps de route."'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q3'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,1,help}', '"Reprends le barème du véhicule retenu, et la distance aller."'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q4'
   and not (content#>'{steps,1,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Expéditeur, destinataire, nature et nombre de colis, masse, date."'::jsonb)
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q5'
   and not (content#>'{steps,2,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"On facture ce qui a été livré et signé, pas ce qui avait été commandé."'::jsonb)
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,1,help}', '"Regarde ce que le devis accepté prévoyait pour le transport."'::jsonb)
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and not (content#>'{steps,0,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,0,help}', '"Reprends les lignes du devis en remplaçant la quantité prévue par la quantité livrée."'::jsonb)
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q3'
   and not (content#>'{steps,1,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Pense à ce qui permet au client de payer et de retrouver sa livraison."'::jsonb)
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q4'
   and not (content#>'{steps,2,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,0,questions,0,help}', '"Un motif est fondé si un document le prouve."'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and not (content#>'{steps,0,questions,0}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,1,help}', '"La remise prévue au contrat s''applique aussi sur l''avoir."'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q3'
   and not (content#>'{steps,1,questions,1}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,1,questions,2,help}', '"Même taux de TVA que sur la facture d''origine."'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q4'
   and not (content#>'{steps,1,questions,2}' ? 'help');

update public.cel_missions
   set content = jsonb_set(content, '{steps,2,questions,0,help}', '"Reconnais l''erreur, annonce l''avoir et dis quand le reliquat sera livré."'::jsonb)
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q5'
   and not (content#>'{steps,2,questions,0}' ? 'help');
