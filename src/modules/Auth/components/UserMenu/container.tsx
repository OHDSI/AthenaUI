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

import { connect } from 'react-redux';
import { Component } from 'react';
import * as get from 'lodash/get';
import coreActions from 'modules/Auth/actions/core';
import { revokeLocalSession } from 'modules/Auth/actions/logout';
import principalActions from 'modules/Auth/actions/principal';
import { roles } from 'modules/Auth/const';
import presenter from './presenter';
import {
  IUserMenuState,
  IUserMenuDispatch,
  IUserMenuProps
} from './presenter';

interface IUserMenuStatefulDispatch {
  loadPrincipal: Function;
}

class UserMenu extends Component<IUserMenuProps & IUserMenuStatefulDispatch, {}> {
  componentWillMount() {
    if (this.props.isLoggedIn) {
      this.props.loadPrincipal();
    }
  }

  componentWillReceiveProps(props: IUserMenuProps) {
    if (this.props.isLoggedIn !== props.isLoggedIn) {
      if (props.isLoggedIn)
        this.props.loadPrincipal();
      else
        this.props.resetPrincipal();
    }
  }

  state = { logoutError: '', loggingOut: false };

  private logout = async () => {
    if (this.state.loggingOut) return;
    this.setState({ loggingOut: true, logoutError: '' });
    try {
      await this.props.logout();
    } catch (error) {
      this.setState({ loggingOut: false, logoutError: 'Could not log out. Please try again.' });
    }
  };

  render() {
    return presenter({
      ...this.props,
      logoutError: this.state.logoutError,
      loggingOut: this.state.loggingOut,
      logout: this.logout,
    });
  }
}

function mapStateToProps(state): IUserMenuState {
  const nameParts = [
    get(state, 'auth.principal.data.firstName', ''),
    get(state, 'auth.principal.data.lastName', '')
  ];
  const fullname = nameParts.filter(part => part).join(' ') || 'Anonymous';
  const userRoles = get(state, 'auth.principal.data.roles', []) || [];
  const isAdmin = userRoles.map(role => role.name).includes(roles.ROLE_ADMIN);

  return {
    isLoggedIn: !!get(state, 'auth.core.token', ''),
    fullname,
    isAdmin,
  };
}

const mapDispatchToProps = function(dispatch) {
  return {
    loadPrincipal: () => dispatch(principalActions.load()),
    resetPrincipal: () => dispatch(principalActions.reset()),
    logout: async () => {
      await revokeLocalSession();
      dispatch(coreActions.setToken(null));
      // Discard account-specific Redux data and any in-flight history requests.
      window.location.replace('/');
    },
  };
};

export default connect<IUserMenuState, IUserMenuDispatch, {}>(
  mapStateToProps,
  mapDispatchToProps
)(UserMenu);
