import * as React from 'react';
import { Link } from 'react-router';
import { FormError, Panel } from 'arachne-ui-components';
import API from 'services/Api';

export default class OpenDownload extends React.Component<{ params: { uuid: string } }, { failed: boolean }> {
  state = { failed: false };
  private active = false;

  async componentDidMount() {
    this.active = true;
    const uuid = encodeURIComponent(this.props.params.uuid);
    try {
      const { access } = await API.service('vocabularies/zip-access').get(uuid) as { access: string };
      if (this.active) {
        window.location.assign('/api/v1/vocabularies/zip/' + uuid + '?access=' + encodeURIComponent(access));
      }
    } catch (error) {
      if (this.active) this.setState({ failed: true });
    }
  }

  componentWillUnmount() {
    this.active = false;
  }

  render() {
    return (
      <Panel title="Download vocabulary bundle">
        {this.state.failed
          ? <FormError error="This download is unavailable for your account." />
          : <p>Your download is starting.</p>}
        <Link to="/vocabulary/download-history">Download history</Link>
      </Panel>
    );
  }
}
