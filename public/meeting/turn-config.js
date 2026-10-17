// TEST CONFIG ONLY: these credentials are exposed to every browser loading this file.
// Rotate credentials after testing and replace with short-lived credentials.
window.CAPSU_TURN_CONFIG = {
  iceServers: [
    { urls: "stun:stun.relay.metered.ca:80" },
    {
      urls: [
        "turn:standard.relay.metered.ca:80",
        "turn:standard.relay.metered.ca:80?transport=tcp",
        "turn:standard.relay.metered.ca:443",
        "turns:standard.relay.metered.ca:443?transport=tcp"
      ],
      username: "39923e90c728d40d3d494061",
      credential: "zkp8rCiGmNRKl1Z5"
    }
  ]
};
