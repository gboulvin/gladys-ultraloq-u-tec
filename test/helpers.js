// Fake U-tec client: records the commands, answers canned readings.
export function createFakeClient(readings = {}) {
  const commands = [];
  return {
    commands,
    readings,
    async discover() {
      return [
        { id: 'L1', name: 'Front door', model: 'Bolt' },
        { id: 'L2', name: 'Garage', model: 'Lever' },
      ];
    },
    async query(id) {
      return { lockState: 'locked', battery: 80, online: true, ...readings[id] };
    },
    async command(id, name) {
      commands.push({ id, name });
    },
  };
}
