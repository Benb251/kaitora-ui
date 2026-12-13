import { networkInterfaces } from 'node:os';
import { BlockList } from 'node:net';
import { preview } from 'vite';

// Keep the built UI on the active Wi-Fi interface, away from VPNs and virtual adapters.
const wifi = Object.entries(networkInterfaces())
  .filter(([name]) => /^(wi-?fi|wlan)(\s+\d+)?$/i.test(name))
  .flatMap(([, entries]) => entries ?? [])
  .filter(({ address, family, internal, cidr }) => family === 'IPv4' && !internal && cidr &&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address));
if (wifi.length !== 1) throw new Error('Cần đúng một địa chỉ Wi-Fi nội bộ để mở bản xem thử.');
const { address, cidr } = wifi[0];
const subnet = new BlockList();
subnet.addSubnet(address, Number(cidr.split('/')[1]), 'ipv4');
const port = 4173;
const url = `http://${address}:${port}/?portrait=live`;
if (process.argv.includes('--check')) {
  console.log('Cấu hình Wi-Fi', cidr, url, 'local check', subnet.check(address));
} else {
  const server = await preview({
    preview: { host: address, port, strictPort: true, cors: false },
    plugins: [{
      name: 'wifi-preview',
      configurePreviewServer({ middlewares }) {
        middlewares.use((req, res, next) => {
          const peer = req.socket.remoteAddress;
          if (peer && subnet.check(peer, 'ipv4') && req.headers.host === `${address}:${port}` &&
              (req.method === 'GET' || req.method === 'HEAD')) return next();
          res.writeHead(403).end();
        });
      },
    }],
  });
  server.printUrls();
  console.log('Nhân vật', url);
}
