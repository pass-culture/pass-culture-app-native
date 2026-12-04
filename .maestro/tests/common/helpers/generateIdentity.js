// ASCII only: Maestro inputText does not support accented characters on Android
const FIRST_NAMES = [
  'Camille',
  'Louise',
  'Jade',
  'Emma',
  'Clara',
  'Lina',
  'Manon',
  'Alice',
  'Lucas',
  'Hugo',
  'Louis',
  'Gabriel',
  'Arthur',
  'Jules',
  'Adam',
  'Nathan',
]
const LAST_NAMES = [
  'Martin',
  'Bernard',
  'Dubois',
  'Thomas',
  'Robert',
  'Richard',
  'Petit',
  'Durand',
  'Leroy',
  'Moreau',
  'Simon',
  'Laurent',
  'Lefebvre',
  'Michel',
  'Garcia',
  'Fournier',
]
const STREETS = [
  'rue de la Paix',
  'avenue de la Gare',
  'boulevard Voltaire',
  'rue Victor Hugo',
  'rue Pasteur',
  'place de la Mairie',
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

output.identity = {
  firstName: pick(FIRST_NAMES),
  lastName: pick(LAST_NAMES),
  streetAddress: `${Math.floor(Math.random() * 99) + 1} ${pick(STREETS)}`,
}
