import { z } from 'zod'

export const loginSchema=z.object({
 email:z.string().trim().email('Saisissez une adresse e-mail valide.'),
 password:z.string().min(1,'Saisissez votre mot de passe.').max(72,'Le mot de passe est trop long.'),
})
export const registerSchema=z.object({
 name:z.string().trim().min(3,'Le nom doit contenir au moins 3 caractères.').max(160,'Le nom est trop long.'),
 email:z.string().trim().email('Saisissez une adresse e-mail valide.'),
 password:z.string().min(12,'12 caractères minimum.').max(72,'72 caractères maximum.').regex(/[a-z]/,'Ajoutez une minuscule.').regex(/[A-Z]/,'Ajoutez une majuscule.').regex(/[0-9]/,'Ajoutez un chiffre.').regex(/[^A-Za-z0-9]/,'Ajoutez un caractère spécial.'),
 password_confirmation:z.string(),
}).refine(data=>data.password===data.password_confirmation,{path:['password_confirmation'],message:'Les deux mots de passe ne correspondent pas.'})
