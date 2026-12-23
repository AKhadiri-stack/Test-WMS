-- Retour arrière de la migration 20 : retire les aides ajoutées sur la série CMD150.
-- Ne retire que les aides dont le texte correspond exactement à celui posé par la migration 20,
-- afin de ne jamais supprimer une aide écrite par le professeur depuis.

update public.cel_missions
   set content = content #- '{steps,0,questions,1,help}'
 where id = 'CMD150-01' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and content#>>'{steps,0,questions,1,help}' = 'Une contrainte se transmet si un autre service doit agir en conséquence : délai, lieu, horaire, conditionnement.';

update public.cel_missions
   set content = content #- '{steps,1,questions,1,help}'
 where id = 'CMD150-01' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q4'
   and content#>>'{steps,1,questions,1,help}' = 'Suis le chemin de la marchandise : on ne peut pas expédier ce qui n''a pas encore été acheté ni reçu.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-01' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q5'
   and content#>>'{steps,2,questions,0,help}' = 'Objet court et daté, rappel de la demande, ce que tu confirmes, ce qui reste à confirmer.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Chaque prestation se facture à l''unité prévue au contrat : repère la ligne du tarif avant de multiplier.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q2'
   and content#>>'{steps,1,questions,0,help}' = 'Le supplément d''urgence s''applique au prix du transport, pas au total du devis.';

update public.cel_missions
   set content = content #- '{steps,1,questions,1,help}'
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q3'
   and content#>>'{steps,1,questions,1,help}' = 'Additionne les prestations et le transport, avant toute TVA.';

update public.cel_missions
   set content = content #- '{steps,1,questions,2,help}'
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q4'
   and content#>>'{steps,1,questions,2,help}' = 'La TVA se calcule sur le total hors taxes.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q6'
   and content#>>'{steps,2,questions,0,help}' = 'Plus la demande est urgente, plus la validité est courte : un prix de transport ne tient pas longtemps.';

update public.cel_missions
   set content = content #- '{steps,2,questions,1,help}'
 where id = 'CMD150-02' and status = 'published'
   and content#>>'{steps,2,questions,1,id}' = 'q7'
   and content#>>'{steps,2,questions,1,help}' = 'Annonce le montant, la validité et ce que le client doit faire pour accepter.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Le stock disponible retire du stock physique ce qui est bloqué en qualité et ce qui est réservé à une autre commande.';

update public.cel_missions
   set content = content #- '{steps,0,questions,1,help}'
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and content#>>'{steps,0,questions,1,help}' = 'Besoin net = ce qu''il faut servir − ce dont tu disposes déjà.';

update public.cel_missions
   set content = content #- '{steps,0,questions,2,help}'
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,0,questions,2,id}' = 'q3'
   and content#>>'{steps,0,questions,2,help}' = 'Ordivia ne vend que par cartons complets : s''il reste un reste, il faut un carton de plus.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q5'
   and content#>>'{steps,1,questions,0,help}' = 'Multiplie la quantité réellement commandée, pas le besoin net.';

update public.cel_missions
   set content = content #- '{steps,1,questions,2,help}'
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q7'
   and content#>>'{steps,1,questions,2,help}' = 'Compare le montant hors taxes de la commande au seuil annoncé dans les conditions.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-03' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q8'
   and content#>>'{steps,2,questions,0,help}' = 'Indique la référence, la quantité, le délai attendu et le lieu de livraison.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Le nombre de cartons figure sur le bon de livraison, pas le nombre d''ordinateurs.';

update public.cel_missions
   set content = content #- '{steps,0,questions,1,help}'
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and content#>>'{steps,0,questions,1,help}' = 'Compare les cartons annoncés sur le bon de livraison et ceux réellement comptés au quai.';

update public.cel_missions
   set content = content #- '{steps,0,questions,2,help}'
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,0,questions,2,id}' = 'q3'
   and content#>>'{steps,0,questions,2,help}' = 'Ne compte que les ordinateurs des cartons effectivement déchargés.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q4'
   and content#>>'{steps,1,questions,0,help}' = 'Un carton ouvert devant le conducteur dont les emballages sont mouillés ne peut pas entrer en stock disponible.';

update public.cel_missions
   set content = content #- '{steps,1,questions,2,help}'
 where id = 'CMD150-04' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q6'
   and content#>>'{steps,1,questions,2,help}' = 'Pense à ce qui ne sera plus possible une fois le camion reparti.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Compare les dimensions du carton à celles de la palette, en essayant les deux sens de pose.';

update public.cel_missions
   set content = content #- '{steps,0,questions,2,help}'
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,0,questions,2,id}' = 'q3'
   and content#>>'{steps,0,questions,2,help}' = 'Une palette entamée reste une palette.';

update public.cel_missions
   set content = content #- '{steps,0,questions,3,help}'
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,0,questions,3,id}' = 'q4'
   and content#>>'{steps,0,questions,3,help}' = 'N''oublie pas la masse de la palette elle-même.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q5'
   and content#>>'{steps,1,questions,0,help}' = 'Les règles portent sur la vitesse, la hauteur de fourches, la visibilité et les piétons.';

update public.cel_missions
   set content = content #- '{steps,1,questions,1,help}'
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q6'
   and content#>>'{steps,1,questions,1,help}' = 'Vérifie la charge maximale de l''emplacement avant d''y envoyer la palette.';

update public.cel_missions
   set content = content #- '{steps,2,questions,1,help}'
 where id = 'CMD150-05' and status = 'published'
   and content#>>'{steps,2,questions,1,id}' = 'q8'
   and content#>>'{steps,2,questions,1,help}' = 'Les produits bloqués ne sont pas disponibles tant que le litige n''est pas tranché.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Tu ne peux préparer que ce que le stock disponible permet, pas ce que la commande demande.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q3'
   and content#>>'{steps,1,questions,0,help}' = 'Le dernier carton peut être incomplet.';

update public.cel_missions
   set content = content #- '{steps,1,questions,1,help}'
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q4'
   and content#>>'{steps,1,questions,1,help}' = 'Une palette entamée compte pour une palette.';

update public.cel_missions
   set content = content #- '{steps,1,questions,2,help}'
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q5'
   and content#>>'{steps,1,questions,2,help}' = 'Additionne les ordinateurs emballés, les cartons vides et les palettes.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-06' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q6'
   and content#>>'{steps,2,questions,0,help}' = 'Annonce ce qui part, ce qui ne part pas, et quand le reste arrivera.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Vérifie d''abord ce qui doit entrer : la masse et le nombre de palettes.';

update public.cel_missions
   set content = content #- '{steps,0,questions,1,help}'
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and content#>>'{steps,0,questions,1,help}' = 'Un critère de capacité et un critère de coût ou de délai suffisent.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q3'
   and content#>>'{steps,1,questions,0,help}' = 'Remonte depuis l''heure de livraison en ajoutant le temps de route.';

update public.cel_missions
   set content = content #- '{steps,1,questions,1,help}'
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q4'
   and content#>>'{steps,1,questions,1,help}' = 'Reprends le barème du véhicule retenu, et la distance aller.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-07' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q5'
   and content#>>'{steps,2,questions,0,help}' = 'Expéditeur, destinataire, nature et nombre de colis, masse, date.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'On facture ce qui a été livré et signé, pas ce qui avait été commandé.';

update public.cel_missions
   set content = content #- '{steps,0,questions,1,help}'
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,0,questions,1,id}' = 'q2'
   and content#>>'{steps,0,questions,1,help}' = 'Regarde ce que le devis accepté prévoyait pour le transport.';

update public.cel_missions
   set content = content #- '{steps,1,questions,0,help}'
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,1,questions,0,id}' = 'q3'
   and content#>>'{steps,1,questions,0,help}' = 'Reprends les lignes du devis en remplaçant la quantité prévue par la quantité livrée.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-08' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q4'
   and content#>>'{steps,2,questions,0,help}' = 'Pense à ce qui permet au client de payer et de retrouver sa livraison.';

update public.cel_missions
   set content = content #- '{steps,0,questions,0,help}'
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,0,questions,0,id}' = 'q1'
   and content#>>'{steps,0,questions,0,help}' = 'Un motif est fondé si un document le prouve.';

update public.cel_missions
   set content = content #- '{steps,1,questions,1,help}'
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,1,questions,1,id}' = 'q3'
   and content#>>'{steps,1,questions,1,help}' = 'La remise prévue au contrat s''applique aussi sur l''avoir.';

update public.cel_missions
   set content = content #- '{steps,1,questions,2,help}'
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,1,questions,2,id}' = 'q4'
   and content#>>'{steps,1,questions,2,help}' = 'Même taux de TVA que sur la facture d''origine.';

update public.cel_missions
   set content = content #- '{steps,2,questions,0,help}'
 where id = 'CMD150-09' and status = 'published'
   and content#>>'{steps,2,questions,0,id}' = 'q5'
   and content#>>'{steps,2,questions,0,help}' = 'Reconnais l''erreur, annonce l''avoir et dis quand le reliquat sera livré.';
