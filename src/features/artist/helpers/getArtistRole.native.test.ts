import { ArtistType, CategoryIdEnum } from 'api/gen'
import { getArtistRole } from 'features/artist/helpers/getArtistRole'

describe('getArtistRole', () => {
  describe('Independent roles of the category', () => {
    it.each([
      [ArtistType.adapter, 'Adaptateur', 'Adaptateurs'],
      [ArtistType.afterword_author, 'Auteur de la postface', 'Auteurs de la postface'],
      [ArtistType.cartographer, 'Cartographe', 'Cartographes'],
      [ArtistType.co_author, 'Co-auteur', 'Co-auteurs'],
      [ArtistType.collection_director, 'Directeur de collection', 'Directeurs de collection'],
      [ArtistType.comic_artist, 'Dessinateur', 'Dessinateurs'],
      [ArtistType.creator, 'Créateur', 'Créateurs'],
      [ArtistType.editorial_coordinator, 'Coordinateur éditorial', 'Coordinateurs éditoriaux'],
      [ArtistType.foreword_author, 'Auteur de l’avant-propos', 'Auteurs de l’avant-propos'],
      [ArtistType.illustrator, 'Illustrateur', 'Illustrateurs'],
      [ArtistType.introduction_author, 'Auteur de l’introduction', 'Auteurs de l’introduction'],
      [ArtistType.main_subject, 'Sujet du livre', 'Sujets du livre'],
      [ArtistType.narrator, 'Narrateur', 'Narrateurs'],
      [ArtistType.original_author, 'Auteur original', 'Auteurs originaux'],
      [ArtistType.photographer, 'Photographe', 'Photographes'],
      [ArtistType.posthumous_completer, 'Suite écrite par', 'Suites écrites par'],
      [ArtistType.preface_author, 'Préfacier', 'Préfaciers'],
      [ArtistType.revised_translator, 'Réviseur', 'Réviseurs'],
      [ArtistType.scriptwriter, 'Scénariste', 'Scénaristes'],
      [ArtistType.thesis_director, 'Directeur de thèse', 'Directeurs de thèse'],
      [ArtistType.translator, 'Traducteur', 'Traducteurs'],
      [ArtistType.volume_editor, 'Responsable de volume', 'Responsables de volume'],
    ])('should return labels for %s role', (role, singular, plural) => {
      expect(getArtistRole(role, CategoryIdEnum.LIVRE)).toEqual(singular)
      expect(getArtistRole(role, CategoryIdEnum.LIVRE, true)).toEqual(plural)
    })

    it('should return singular role by default', () => {
      expect(getArtistRole(ArtistType.film_actor)).toEqual('Acteur')
    })

    it('should return plural role if specified', () => {
      expect(getArtistRole(ArtistType.film_actor, undefined, true)).toEqual('Acteurs')
    })
  })

  describe('Roles dependent on the category', () => {
    describe('Singular role', () => {
      it('should return "Interprète" for a SPECTACLE performer', () => {
        expect(getArtistRole(ArtistType.performer, CategoryIdEnum.SPECTACLE)).toEqual('Interprète')
      })

      it('should return "Artiste" for a MUSIQUE_LIVE performer', () => {
        expect(getArtistRole(ArtistType.performer, CategoryIdEnum.MUSIQUE_LIVE)).toEqual('Artiste')
      })

      it('should return "Artiste" for a MUSIQUE_ENREGISTREE performer', () => {
        expect(getArtistRole(ArtistType.performer, CategoryIdEnum.MUSIQUE_ENREGISTREE)).toEqual(
          'Artiste'
        )
      })
    })

    describe('Plural role', () => {
      it('should return "Interprètes" for a SPECTACLE performer', () => {
        expect(getArtistRole(ArtistType.performer, CategoryIdEnum.SPECTACLE, true)).toEqual(
          'Interprètes'
        )
      })

      it('should return "Artistes" for a MUSIQUE_LIVE performer', () => {
        expect(getArtistRole(ArtistType.performer, CategoryIdEnum.MUSIQUE_LIVE, true)).toEqual(
          'Artistes'
        )
      })

      it('should return "Artistes" for a MUSIQUE_ENREGISTREE performer', () => {
        expect(
          getArtistRole(ArtistType.performer, CategoryIdEnum.MUSIQUE_ENREGISTREE, true)
        ).toEqual('Artistes')
      })
    })
  })

  it('should return "Artiste(s)" for a category not linked to a role', () => {
    expect(getArtistRole(ArtistType.performer, CategoryIdEnum.CINEMA)).toBe('Artiste')
    expect(getArtistRole(ArtistType.performer, CategoryIdEnum.CINEMA, true)).toBe('Artistes')
  })

  it('should return "Artiste(s)" for a category linked to a role but not specified', () => {
    expect(getArtistRole(ArtistType.performer, undefined)).toBe('Artiste')
    expect(getArtistRole(ArtistType.performer, undefined, true)).toBe('Artistes')
  })
})
