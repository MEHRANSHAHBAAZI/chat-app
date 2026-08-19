const fs = require('fs');
const Docker = require('dockerode');

const socketPath = fs.existsSync('/var/run/docker.sock')
  ? '/var/run/docker.sock'
  : '//./pipe/docker_engine';

const docker = new Docker({
  socketPath,
});

async function getUserServiceContainers() {
  return docker.listContainers({
    filters: {
      label: ['com.docker.compose.service=user-service'],
    },
  });
}

async function getCpuUsage(container) {
  const dockerContainer = docker.getContainer(container.Id);

  const stats = await dockerContainer.stats({
    stream: false,
  });

  const cpuDelta =
    stats.cpu_stats.cpu_usage.total_usage -
    stats.precpu_stats.cpu_usage.total_usage;

  const systemDelta =
    stats.cpu_stats.system_cpu_usage -
    stats.precpu_stats.system_cpu_usage;

  const onlineCpus =
    stats.cpu_stats.online_cpus ||
    stats.cpu_stats.cpu_usage.percpu_usage?.length ||
    1;

  const cpuPercent =
    systemDelta > 0
      ? (cpuDelta / systemDelta) * onlineCpus * 100
      : 0;

  return cpuPercent;
}

function getScalingDecision(cpuUsages){
    const averageCpu =
        cpuUsages.reduce((sum, cpu) => sum + cpu, 0) / cpuUsages.length;
    if (averageCpu > 70) {
        return {
            averageCpu,
            action: 'scale-up',
        };
    }

    if (averageCpu < 30) {
        return{
            averageCpu,
            action: 'scale-down',
        };
    }
    return {
        averageCpu,
        action: 'no-change',
    };
}

async function scaleUserService(targetCount) {
  const { exec } = require('child_process');

  return new Promise((resolve, reject) => {
    exec(
      `docker compose -f /workspace/docker-compose.yml -p chat-app up -d --no-recreate --scale user-service=${targetCount} user-service`,
      {
        cwd: '..',
      },
      (error, stdout, stderr) => {
        if (error) {
          console.error(stderr);
          reject(error);
          return;
        }

        console.log(stdout);
        resolve();
      },
    );
  });
}

async function main() {
  const containers = await getUserServiceContainers();

  console.log(`User service instances: ${containers.length}`);

  const cpuUsages = [];

  for (const container of containers) {
    const cpu = await getCpuUsage(container);

    cpuUsages.push(cpu);

    console.log(
      `${container.Names[0]} → CPU: ${cpu.toFixed(2)}%`,
    );
  }

  const decision = getScalingDecision(cpuUsages);

  console.log(
    `Average CPU: ${decision.averageCpu.toFixed(2)}%`,
  );

  console.log(`Decision: ${decision.action}`);

  if (decision.action === 'scale-up') {
    await scaleUserService(containers.length + 1);
  }

  if (decision.action === 'scale-down' && containers.length > 1) {
    await scaleUserService(containers.length - 1);
  }
}

async function loop() {
  try {
    await main();
  } catch (error) {
    console.error('Autoscaler error:', error);
  }

  setTimeout(loop, 10000);
}

loop();