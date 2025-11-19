import { Application } from 'express';
import request from 'supertest';
import { createApp } from '../../app';

let app: Application;

export function getTestApp(): Application {
  if (!app) {
    app = createApp();
  }
  return app;
}

export function makeRequest() {
  return request(getTestApp());
}

export function makeAuthenticatedRequest(accessToken: string) {
  return request(getTestApp()).set('Authorization', `Bearer ${accessToken}`);
}
