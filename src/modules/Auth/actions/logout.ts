/*
 *
 * Copyright 2018 Odysseus Data Services, inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 *  limitations under the License.
 *
 * Company: Odysseus Data Services, Inc.
 * Product Owner/Architecture: Gregory Klebanov
 * Authors: Alexandr Saltykov, Pavel Grafkin, Vitaly Koulakov, Anton Gackovka
 * Created: March 3, 2017
 *
 */

import services from '../apiServices';
import API from 'services/Api';
import Auth from 'services/Auth';

// The account switcher and user menu can request the same logout concurrently.
let pending: { token: unknown, request: Promise<void> };

export function revokeLocalSession(): Promise<void> {
  const token = Auth.getAuthToken();
  if (pending && pending.token === token) return pending.request;

  const request = Promise.resolve(API.service('users/logout').create({})).then(() => {});
  pending = { token, request };
  const clear = () => {
    if (pending && pending.request === request) pending = undefined;
  };
  request.then(clear, clear);
  return request;
}

function logout() {
  return services.auth_logout.find();
}

export default {
  logout,
};
