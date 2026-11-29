import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { version as APP_VERSION } from './package.json';
import { renderSeoPageApplicationUseCase } from './server/application/usecases/renderSeoPageApplicationUseCase';
import { renderSitemapApplicationUseCase } from './server/application/usecases/renderSitemapApplicationUseCase';
import adminRouter from './server/domain/admin/routes/adminRoutes';
import climaWindRouter from './server/domain/climawind/routes/climaWindRoutes';
import { publicEventsRouter } from './server/domain/events/routes/eventRoutes';
import favoriteRouter from './server/domain/favorites/routes/favoriteRoutes';
import insightsRouter from './server/domain/insights/routes/insightsRoutes';
import mediaRouter from './server/domain/media/routes/mediaRoutes';
import notificationRouter from './server/domain/notifications/routes/notificationRoutes';
import partnerRouter from './server/domain/partners/routes/partnerRoutes';
import { PaymentController } from './server/interfaces/http/payment/paymentController';
import paymentRouter from './server/interfaces/http/payment/paymentRoutes';
import {
  adminReviewReportRouter,
  reviewReportRouter,
} from './server/domain/reviews/routes/reviewReportRoutes';
import reviewRouter from './server/domain/reviews/routes/reviewRoutes';
import { isKnownPagePath } from './server/domain/seo';
import ticketingRouter, {
  adminTicketingEventsRouter,
} from './server/domain/ticketing/routes/ticketingRoutes';
import userRouter from './server/domain/users/routes/userRoutes';
import { verifyAppCheck } from './server/infrastructure/auth/appCheckMiddleware';
import { verifyInternalJobKey } from './server/infrastructure/auth/internalJobAuth';
import { isDirectCloudRunHost } from './server/infrastructure/config/canonicalHost';
import { resolveTrustProxyHops } from './server/infrastructure/config/trustProxy';
import {
  installStructuredConsole,
  logContextFromTraceHeader,
  runWithLogContext,
} from './server/infrastructure/logging/structuredLog';
import { adminAuditTrail } from './server/interfaces/http/admin/adminAuditTrail';
import adminDestinationRouter from './server/interfaces/http/admin/adminDestinationRoutes';
import adminListingRouter from './server/interfaces/http/admin/adminListingRoutes';
import adminReportsRouter from './server/interfaces/http/admin/adminReportsRoutes';
import billingRouter from './server/interfaces/http/billing/billingRoutes';
import {
  bookingsRouter,
  partnerEstablishmentsRouter,
  partnerOffersRouter,
} from './server/interfaces/http/bookings/bookingsRoutes';
import { InternalBookingsController } from './server/interfaces/http/bookings/internalBookingsController';
import { courtesyRouter } from './server/interfaces/http/courtesies/courtesyRoutes';
import listingStatsRouter from './server/interfaces/http/insights/listingStatsRoutes';
import partnerClosureRouter from './server/interfaces/http/partners/partnerClosureRoutes';
import partnerRegistrationRouter from './server/interfaces/http/partners/partnerRegistrationRoutes';
import partnerContentRouter from './server/interfaces/http/partnerContent/partnerContentRoutes';
import listingPlanRouter from './server/interfaces/http/listingPlans/listingPlanRoutes';
import listingVerificationRouter from './server/interfaces/http/listingVerifications/listingVerificationRoutes';
import listingClaimRouter from './server/interfaces/http/listingClaims/listingClaimRoutes';
import { adminMessageRouter } from './server/interfaces/http/notifications/adminMessageRoutes';
import { InternalNotificationsController } from './server/interfaces/http/notifications/internalNotificationsController';
import { InternalTermsController } from './server/interfaces/http/notifications/internalTermsController';
import partnerHomeRouter from './server/interfaces/http/partnerHome/partnerHomeRoutes';
import { InternalPartnersController } from './server/interfaces/http/partners/internalPartnersController';
import paymentAccountRouter, {
  adminAccountDebtRouter,
} from './server/interfaces/http/paymentAccounts/paymentAccountRoutes';
import { InternalPayoutsController } from './server/interfaces/http/payouts/internalPayoutsController';
import promoCodesRouter from './server/interfaces/http/promoCodes/promoCodesRoutes';
import { gateStaffRouter } from './server/interfaces/http/gateStaff/gateStaffRoutes';
import { promoterLinkRouter } from './server/interfaces/http/promoters/promoterLinkRoute';
import { promoterRouter } from './server/interfaces/http/promoters/promoterRoutes';
import {
  adminSaleClaimRouter,
  saleClaimRouter,
} from './server/interfaces/http/saleClaims/saleClaimRoutes';
import { InternalTicketingController } from './server/interfaces/http/ticketing/internalTicketingController';
import { ticketTransferRouter } from './server/interfaces/http/ticketTransfers/ticketTransferRoutes';
import clientErrorRouter from './server/interfaces/http/clientErrors/clientErrorRoutes';
import { apiNotFound } from './server/interfaces/http/middlewares/apiNotFound';
import accountDeletionRouter from './server/interfaces/http/users/accountDeletionRoutes';
import ticketOrderPaymentRouter from './server/interfaces/http/ticketing/ticketOrderPaymentRoutes';
import { usernameClaimRouter } from './server/interfaces/http/users/usernameClaimRoutes';

async function startServer() {
  const app = express();
  const rawPort = process.env.PORT ?? '3000';
  const PORT = Number(rawPort);
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error(`PORT inválida: ${rawPort}`);
  }
  app.set('trust proxy', resolveTrustProxyHops());
  if (process.env.NODE_ENV === 'production') {
    installStructuredConsole(process.env.K_SERVICE);
  }
  const logProjectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  // Cada requisição ganha requestId e trace nos logs (AGENTS.md §10.3).
  app.use((req, _res, next) => {
    runWithLogContext(
      logContextFromTraceHeader(req.header('x-cloud-trace-context'), logProjectId),
      next
    );
  });
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction) {
    app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
              "'self'",
              "'unsafe-inline'",
              // Leitor de QR da portaria (zxing-wasm, D20): compila o .wasm servido do próprio domínio.
              "'wasm-unsafe-eval'",
              'https://apis.google.com',
              'https://*.firebaseapp.com',
              'https://js.stripe.com',
              'https://connect-js.stripe.com',
              'https://www.google.com',
              'https://www.gstatic.com',
              'https://www.recaptcha.net',
              // Google Analytics 4 (index.html).
              'https://www.googletagmanager.com',
            ],
            styleSrc: ["'self'", "'unsafe-inline'"],
            fontSrc: ["'self'", 'data:'],
            imgSrc: [
              "'self'",
              'data:',
              'blob:',
              'https:',
              'https://*.googleusercontent.com',
              'https://firebasestorage.googleapis.com',
              'https://*.stripe.com',
            ],
            connectSrc: [
              "'self'",
              'https://*.googleapis.com',
              'https://*.firebaseio.com',
              'https://identitytoolkit.googleapis.com',
              'https://securetoken.googleapis.com',
              'https://api.stripe.com',
              'https://connect-js.stripe.com',
              'https://*.stripe.com',
              'https://api.open-meteo.com',
              // App Check (reCAPTCHA Enterprise): o script do reCAPTCHA chama estes caminhos.
              'https://www.google.com/recaptcha/',
              'https://www.gstatic.com/recaptcha/',
              'https://www.recaptcha.net/recaptcha/',
              // Google Analytics 4: envio das visitas.
              'https://www.googletagmanager.com',
              'https://*.google-analytics.com',
              'https://*.analytics.google.com',
              'wss:',
            ],
            frameSrc: [
              "'self'",
              'https://*.firebaseapp.com',
              'https://*.google.com',
              'https://js.stripe.com',
              'https://hooks.stripe.com',
              'https://connect-js.stripe.com',
              'https://*.stripe.com',
            ],
            objectSrc: ["'none'"],
          },
        },
        crossOriginEmbedderPolicy: false,
      })
    );
  } else {
    app.use(
      helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
      })
    );
  }
  app.use(compression());

  // 1. Stripe Webhook com raw body ANTES do express.json() e fora do App Check
  app.post(
    '/api/payment/webhook/stripe',
    express.raw({
      type: 'application/json',
      limit: '256kb',
    }),
    PaymentController.stripeWebhook
  );

  // 2. Health e Internal Job (autenticado via X-Internal-Job-Key com timingSafeEqual)
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', version: APP_VERSION });
  });
  // Rotas /internal nunca passam pelo rewrite do Hosting (AGENTS.md §7.9).
  app.post(
    '/internal/ticketing/expire-orders',
    verifyInternalJobKey,
    InternalTicketingController.expireOrders
  );
  app.post('/internal/bookings/expire', verifyInternalJobKey, InternalBookingsController.expire);
  app.post(
    '/internal/notifications/terms-announcements',
    verifyInternalJobKey,
    InternalTermsController.announce
  );
  app.post('/internal/payouts/release', verifyInternalJobKey, InternalPayoutsController.release);
  app.post(
    '/internal/bookings/complete',
    verifyInternalJobKey,
    InternalBookingsController.complete
  );
  app.post(
    '/internal/notifications/dispatch',
    verifyInternalJobKey,
    InternalNotificationsController.dispatch
  );
  app.post(
    '/internal/notifications/reminders',
    verifyInternalJobKey,
    InternalNotificationsController.reminders
  );
  app.post(
    '/internal/notifications/daily-digest',
    verifyInternalJobKey,
    InternalNotificationsController.dailyDigest
  );
  app.post(
    '/internal/partners/check-expiring-plans',
    verifyInternalJobKey,
    InternalPartnersController.checkExpiringPlans
  );

  // 3. App Check para rotas /api/*
  app.use('/api', (req, res, next) => {
    if (req.path === '/health' || req.path.startsWith('/payment/webhook')) {
      return next();
    }
    return verifyAppCheck(req, res, next);
  });

  // 4. express.json()
  app.use((req, res, next) => {
    if (
      (req.path === '/api/users/me/photo' || req.path === '/api/media/images') &&
      req.method === 'POST'
    ) {
      return next();
    }
    return express.json({ limit: '256kb' })(req, res, next);
  });

  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/internal')) {
      return next();
    }
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
    if (isDirectCloudRunHost(host)) {
      return res.redirect(301, `https://useguide.com.br${req.originalUrl || '/'}`);
    }
    next();
  });

  // 5. Normal routes
  // Mudanças feitas por admin vão para o registro de auditoria (A09, escolhas da F4).
  app.use(
    [
      '/api/partners',
      '/api/partner-home',
      '/api/listing-plans',
      '/api/listing-verifications',
      '/api/listing-claims',
      '/api/admin',
    ],
    adminAuditTrail
  );
  app.use('/api/bookings', bookingsRouter);
  app.use('/api/payment/plans', billingRouter);
  app.use('/api/payment-accounts', paymentAccountRouter);
  app.use('/api/partner-home', partnerHomeRouter);
  app.use('/api/promo-codes', promoCodesRouter);
  app.use('/api/sale-claims', saleClaimRouter);
  app.use('/api/ticket-transfers', ticketTransferRouter);
  app.use('/api/courtesies', courtesyRouter);
  app.use('/api/promoters', promoterRouter);
  app.use('/e', promoterLinkRouter);
  app.use('/api/gate-staff', gateStaffRouter);
  app.use('/api/admin/sale-claims', adminSaleClaimRouter);
  app.use('/api/admin/account-debts', adminAccountDebtRouter);
  app.use('/api/payment', paymentRouter);
  app.use('/api/weather', climaWindRouter);
  app.use('/api/admin/notifications', adminMessageRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/users', usernameClaimRouter);
  app.use('/api/users', accountDeletionRouter);
  app.use('/api/users', userRouter);
  app.use('/api/listing-verifications', listingVerificationRouter);
  app.use('/api/listing-claims', listingClaimRouter);
  app.use('/api/listing-plans', listingPlanRouter);
  app.use('/api/partners/offers', partnerOffersRouter);
  app.use('/api/partners/establishments', partnerEstablishmentsRouter);
  // Encerrar o perfil de parceiro passa pelas travas de venda (orquestra vários domínios, §3.4).
  app.use('/api/partners', partnerClosureRouter);
  app.use('/api/partners', partnerRegistrationRouter);
  app.use('/api/partners', partnerContentRouter);
  app.use('/api/partners', partnerRouter);
  app.use('/api/events', publicEventsRouter);
  app.use('/api/admin/destinations', adminDestinationRouter);
  app.use('/api/admin/listings', adminListingRouter);
  app.use('/api/admin/events', adminTicketingEventsRouter);
  app.use('/api/ticketing', ticketOrderPaymentRouter);
  app.use('/api/ticketing', ticketingRouter);
  app.use('/api/reviews', reviewRouter);
  app.use('/api/review-reports', reviewReportRouter);
  app.use('/api/admin/review-reports', adminReviewReportRouter);
  app.use('/api/insights/stats', listingStatsRouter);
  app.use('/api/insights', insightsRouter);
  app.use('/api/admin', adminReportsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/favorites', favoriteRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/client-errors', clientErrorRouter);
  app.use('/api', apiNotFound);

  // Erros não tratados (inclusive do body-parser) nunca devolvem a mensagem interna (AGENTS.md §10.2).
  app.use(
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      const details = (err ?? {}) as {
        name?: string;
        type?: string;
        status?: number;
        statusCode?: number;
      };
      const rawStatus = details.status ?? details.statusCode;
      const statusCode = rawStatus && rawStatus >= 400 && rawStatus < 500 ? rawStatus : 500;
      console.error('[Error Handler]', { name: details.name, type: details.type, statusCode });
      const error =
        statusCode === 413
          ? { code: 'PAYLOAD_TOO_LARGE', message: 'Requisição grande demais.' }
          : statusCode < 500
            ? { code: 'BAD_REQUEST', message: 'Requisição inválida.' }
            : { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' };
      res.status(statusCode).json({ error });
    }
  );

  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const xml = await renderSitemapApplicationUseCase();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
      res.send(xml);
    } catch (error) {
      console.error('[sitemap]', error instanceof Error ? error.message : error);
      res.status(503).end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // index: false — o HTML sempre passa pelo SEO; o Hosting já entrega a home "/" estática.
    app.use(express.static(distPath, { index: false }));
    app.get('*all', async (req, res) => {
      try {
        const html = await renderSeoPageApplicationUseCase({
          path: req.path,
          query: req.query as Record<string, unknown>,
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        // A CDN do Hosting guarda por 5 min; o navegador sempre revalida.
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
        // Endereço que não existe: o app mostra "Página não encontrada" com status 404 de verdade.
        res.status(isKnownPagePath(req.path) ? 200 : 404).send(html);
      } catch (error) {
        console.error('[SEO render]', error instanceof Error ? error.message : error);
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.info(`[App Control Plane] Servidor executando em http://localhost:${PORT}`);
  });
  const shutdown = (signal: string) => {
    console.info(`\n[Server] Recebido ${signal}. Encerrando o servidor de forma graciosa...`);
    server.close(() => {
      console.info('[Server] Servidor Express encerrado.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('[Server] Não foi possível fechar as conexões a tempo, forçando encerramento.');
      process.exit(1);
    }, 10000);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
startServer();
