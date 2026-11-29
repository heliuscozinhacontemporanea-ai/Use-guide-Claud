import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthenticatedUserContext } from '../../../shared/kernel/authenticatedUserContext';
import { GuideDomainError } from '../errors/guideDomainError';
import { GuidePort } from '../ports/guidePort';
import { GuideService } from './guideService';

function createGuidePortMock(): GuidePort {
  return {
    createItem: vi.fn(),
    updateItem: vi.fn(),
    setPublication: vi.fn(),
    deleteItem: vi.fn(),
    getItemById: vi.fn(),
    updateItemVerification: vi.fn(),
    updateReviewAggregate: vi.fn(),
    setItemCardSummary: vi.fn(),
    setDestinationPhoto: vi.fn(),
    deleteResourcesByOwner: vi.fn(),
    getAllItems: vi.fn(),
    listItemsByOwner: vi.fn(),
    getItemContact: vi.fn(),
    setItemContact: vi.fn(),
    deleteItemContact: vi.fn(),
    transferOwner: vi.fn(),
  };
}

describe('GuideService', () => {
  let port: GuidePort;
  let service: GuideService;

  beforeEach(() => {
    vi.clearAllMocks();
    port = createGuidePortMock();
    service = new GuideService(port);
  });

  const adminUser: AuthenticatedUserContext = {
    uid: 'admin-1',
    role: 'admin',
    admin: true,
  };

  const partnerUser: AuthenticatedUserContext = {
    uid: 'partner-1',
    role: 'partner',
    admin: false,
  };

  const clientUser: AuthenticatedUserContext = {
    uid: 'client-1',
    role: 'user',
    admin: false,
  };

  describe('createItem', () => {
    it('deve permitir parceiro criar item', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-123');

      const result = await service.createItem(partnerUser, {
        name: 'Praia do Amor',
        description: 'Bela praia',
        category: 'sight',
        image: 'https://img.jpg',
        images: [],
        location: 'pipa',
      });

      expect(result).toBe('item-123');
      expect(port.createItem).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Praia do Amor',
          ownerId: 'partner-1',
        })
      );
    });

    it('deve impedir usuário comum (client) de criar item', async () => {
      await expect(
        service.createItem(clientUser, {
          name: 'Praia do Amor',
          description: 'Bela praia',
          category: 'sight',
          image: 'https://img.jpg',
          images: [],
          location: 'pipa',
        })
      ).rejects.toThrow(GuideDomainError);
    });

    it('deve permitir admin criar dicas e lugares de todas as categorias (F4)', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-admin');

      for (const category of [
        'tips',
        'tour',
        'sight',
        'hotel',
        'restaurant',
        'transfer',
        'rental',
      ] as const) {
        const result = await service.createItem(adminUser, {
          name: `Conteúdo ${category}`,
          description: 'Editorial',
          category,
          image: 'https://img.jpg',
          images: [],
          location: 'Jericoacoara',
        });
        expect(result).toBe('item-admin');
      }
    });

    it('deve bloquear admin de criar perfil de produtor com FORBIDDEN', async () => {
      for (const category of ['producer'] as const) {
        await expect(
          service.createItem(adminUser, {
            name: `Estabelecimento ${category}`,
            description: 'Privado',
            category,
            image: 'https://img.jpg',
            images: [],
            location: 'Jericoacoara',
          })
        ).rejects.toMatchObject({
          code: 'FORBIDDEN',
        });
      }
      expect(port.createItem).not.toHaveBeenCalled();
    });

    it('deve permitir partner criar hotel, restaurant, sight, tour, transfer, rental e producer', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-partner');

      for (const category of [
        'hotel',
        'restaurant',
        'sight',
        'tour',
        'transfer',
        'rental',
        'producer',
      ] as const) {
        const result = await service.createItem(partnerUser, {
          name: `Parceiro ${category}`,
          description: 'Descrição',
          category,
          image: 'https://img.jpg',
          images: [],
          location: 'Jericoacoara',
        });
        expect(result).toBe('item-partner');
      }
    });

    it('deve bloquear partner de criar tips com FORBIDDEN', async () => {
      for (const category of ['tips'] as const) {
        await expect(
          service.createItem(partnerUser, {
            name: `Editorial ${category}`,
            description: 'Descrição',
            category,
            image: 'https://img.jpg',
            images: [],
            location: 'Jericoacoara',
          })
        ).rejects.toMatchObject({
          code: 'FORBIDDEN',
        });
      }
      expect(port.createItem).not.toHaveBeenCalled();
    });
  });

  describe('nome do negócio (D35, item 10)', () => {
    const place = {
      description: '',
      category: 'restaurant' as const,
      image: '',
      images: [],
      location: '',
    };

    it('parceiro não usa "Use Guide" no nome, nem disfarçado', async () => {
      for (const name of ['Use Guide Oficial', 'Restaurante Us3 Guide', 'use.guide']) {
        await expect(service.createItem(partnerUser, { ...place, name })).rejects.toMatchObject({
          code: 'LISTING_NAME_RESERVED',
        });
      }
      expect(port.createItem).not.toHaveBeenCalled();
    });

    it('a regra vale também ao renomear', async () => {
      vi.mocked(port.getItemById).mockResolvedValue({
        id: 'item-1',
        name: 'Cantinho',
        ...place,
        ownerId: 'partner-1',
        isActive: true,
        rating: 0,
        reviewCount: 0,
        isVerified: false,
        verifiedUntil: null,
        verificationType: null,
        isVerificationSuspended: false,
        publication: 'draft',
      });
      await expect(
        service.updateItem(partnerUser, 'item-1', { name: 'Cantinho Use Guide' })
      ).rejects.toMatchObject({ code: 'LISTING_NAME_RESERVED' });
      expect(port.updateItem).not.toHaveBeenCalled();
    });

    it('o admin pode, e nomes parecidos passam', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-9');
      await expect(
        service.createItem(adminUser, { ...place, name: 'Dicas do Use Guide' })
      ).resolves.toBe('item-9');
      await expect(
        service.createItem(partnerUser, { ...place, name: 'Pousada Guide Jeri' })
      ).resolves.toBe('item-9');
    });
  });

  describe('fuso do lugar (D28)', () => {
    it('calcula o fuso pelo estado e pela cidade; o cliente não manda fuso', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-1');
      await service.createItem(partnerUser, {
        name: 'Passeio no Encontro das Águas',
        description: 'Barco',
        category: 'tour',
        image: 'https://img.jpg',
        images: [],
        location: 'Centro',
        state: 'AM',
        city: 'Manaus',
      });
      expect(port.createItem).toHaveBeenCalledWith(
        expect.objectContaining({ state: 'AM', city: 'Manaus', timeZone: 'America/Manaus' })
      );
    });

    it('ao mudar só a cidade, usa o estado que já estava gravado', async () => {
      vi.mocked(port.getItemById).mockResolvedValue({
        id: 'item-1',
        ownerId: 'partner-1',
        state: 'AM',
        city: 'Manaus',
      } as never);
      await service.updateItem(partnerUser, 'item-1', { city: 'Tabatinga' });
      expect(port.updateItem).toHaveBeenCalledWith('item-1', {
        city: 'Tabatinga',
        timeZone: 'America/Eirunepe',
      });
      await service.updateItem(partnerUser, 'item-1', { name: 'Outro nome' });
      expect(port.updateItem).toHaveBeenLastCalledWith('item-1', { name: 'Outro nome' });
    });
  });

  describe('updateItem', () => {
    it('deve permitir admin atualizar item de qualquer dono', async () => {
      vi.mocked(port.getItemById).mockResolvedValue({
        id: 'item-1',
        name: 'Restaurante A',
        description: 'Desc',
        category: 'restaurant',
        image: 'img.jpg',
        images: [],
        location: 'pipa',
        ownerId: 'other-owner',
        isActive: true,
        rating: 0,
        reviewCount: 0,
        isVerified: false,
        verifiedUntil: null,
        verificationType: null,
        isVerificationSuspended: false,
        publication: 'published',
      });

      await service.updateItem(adminUser, 'item-1', {
        name: 'Restaurante A Atualizado',
      });

      expect(port.updateItem).toHaveBeenCalledWith('item-1', {
        name: 'Restaurante A Atualizado',
      });
    });

    it('deve impedir parceiro de atualizar item de outro parceiro', async () => {
      vi.mocked(port.getItemById).mockResolvedValue({
        id: 'item-1',
        name: 'Restaurante A',
        description: 'Desc',
        category: 'restaurant',
        image: 'img.jpg',
        images: [],
        location: 'pipa',
        ownerId: 'different-partner',
        isActive: true,
        rating: 0,
        reviewCount: 0,
        isVerified: false,
        verifiedUntil: null,
        verificationType: null,
        isVerificationSuspended: false,
        publication: 'published',
      });

      await expect(
        service.updateItem(partnerUser, 'item-1', {
          name: 'Tentativa Hacker',
        })
      ).rejects.toThrow(GuideDomainError);
    });
  });

  describe('deleteItem', () => {
    it('deve permitir parceiro deletar o próprio item', async () => {
      vi.mocked(port.getItemById).mockResolvedValue({
        id: 'item-1',
        name: 'Restaurante A',
        description: 'Desc',
        category: 'restaurant',
        image: 'img.jpg',
        images: [],
        location: 'pipa',
        ownerId: 'partner-1',
        isActive: true,
        rating: 0,
        reviewCount: 0,
        isVerified: false,
        verifiedUntil: null,
        verificationType: null,
        isVerificationSuspended: false,
        publication: 'published',
      });

      await service.deleteItem(partnerUser, 'item-1');
      expect(port.deleteItem).toHaveBeenCalledWith('item-1');
    });

    it('deve lançar NOT_FOUND se item não existir', async () => {
      vi.mocked(port.getItemById).mockResolvedValue(null);

      await expect(service.deleteItem(partnerUser, 'item-inexistente')).rejects.toThrow(
        'Item não encontrado'
      );
    });
  });

  describe('updateItemVerification', () => {
    it('delegates verification update to the Guide port', async () => {
      await service.updateItemVerification('item-1', {
        isVerified: true,
        verifiedUntil: '2026-12-31T23:59:59.000Z',
        verificationType: 'annual',
        isVerificationSuspended: false,
      });
      expect(port.updateItemVerification).toHaveBeenCalledWith('item-1', {
        isVerified: true,
        verifiedUntil: '2026-12-31T23:59:59.000Z',
        verificationType: 'annual',
        isVerificationSuspended: false,
      });
    });

    it('rejeita itemId vazio', async () => {
      await expect(
        service.updateItemVerification('   ', {
          isVerified: true,
          verifiedUntil: null,
          verificationType: null,
          isVerificationSuspended: false,
        })
      ).rejects.toMatchObject({
        code: 'INVALID_ID',
      });
      expect(port.updateItemVerification).not.toHaveBeenCalled();
    });
  });

  describe('anúncio que vende pelo app (C2/B37)', () => {
    const tour = {
      name: 'Buggy do Preá',
      description: 'Volta pelas dunas.',
      category: 'tour' as const,
      image: '',
      images: [],
      location: 'Preá',
      phone: '+5588999990000',
      instagramLink: 'https://instagram.com/buggy',
      websiteLink: 'https://buggy.com.br',
    };

    it('guarda o telefone no contato privado e não publica redes nem site', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-1');
      await service.createItem(partnerUser, tour);
      const published = vi.mocked(port.createItem).mock.calls[0]?.[0];
      expect(published).not.toHaveProperty('phone');
      expect(published).not.toHaveProperty('instagramLink');
      expect(published).not.toHaveProperty('websiteLink');
      expect(port.setItemContact).toHaveBeenCalledWith('item-1', { phone: '+5588999990000' });
    });

    it('recusa contato escrito na descrição, apontando o campo', async () => {
      await expect(
        service.createItem(partnerUser, { ...tour, description: 'Chame no (88) 99999-0000' })
      ).rejects.toMatchObject({
        code: 'CONTACT_IN_TEXT',
        details: { field: 'description', found: ['(88) 99999-0000'] },
      });
      expect(port.createItem).not.toHaveBeenCalled();
    });

    it('vitrine continua com o contato no anúncio', async () => {
      vi.mocked(port.createItem).mockResolvedValue('item-2');
      await service.createItem(partnerUser, { ...tour, category: 'restaurant' });
      expect(vi.mocked(port.createItem).mock.calls[0]?.[0]).toMatchObject({
        phone: '+5588999990000',
        instagramLink: 'https://instagram.com/buggy',
      });
      expect(port.setItemContact).not.toHaveBeenCalled();
    });
  });
});
