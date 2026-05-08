#!/usr/bin/env python3
"""
TicketMaster AWS Academy — Script de Despliegue Simple
Crea: Security Group + EC2 t2.micro con Node.js + SQLite
NO crea VPC nueva (usa la default de Academy)
NO crea RDS (usa SQLite existente)

Uso:
  python3 deploy_academy.py          # Desplegar
  python3 deploy_academy.py destroy  # Eliminar todo
  python3 deploy_academy.py status   # Ver estado
"""

import boto3
import json
import time
import sys
import os

REGION       = 'us-east-1'
PROJECT      = 'ticketmaster'
GITHUB_REPO  = 'https://github.com/alancastellanoos/ticketmaster.git'
INSTANCE_TYPE = 't2.micro'
# Amazon Linux 2023 AMI en us-east-1
AMI_ID       = 'ami-0eb38b817b93460ac'
STATE_FILE   = 'aws_state.json'

ec2c = boto3.client('ec2', region_name=REGION)
ec2r = boto3.resource('ec2', region_name=REGION)


def log(msg, icon='>>'):
    print(f'[{icon}] {msg}')


def save(state):
    with open(STATE_FILE, 'w') as f:
        json.dump(state, f, indent=2)


def load():
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE) as f:
            return json.load(f)
    return {}


# ── OBTENER VPC Y SUBNET POR DEFECTO ─────────────────────────────────────────
def get_default_vpc_and_subnet():
    log('Obteniendo VPC por defecto...')
    vpcs = ec2c.describe_vpcs(Filters=[{'Name': 'isDefault', 'Values': ['true']}])
    if not vpcs['Vpcs']:
        raise Exception('No se encontro VPC por defecto. Contacta al administrador.')
    vpc_id = vpcs['Vpcs'][0]['VpcId']

    subnets = ec2c.describe_subnets(Filters=[
        {'Name': 'vpc-id', 'Values': [vpc_id]},
        {'Name': 'default-for-az', 'Values': ['true']},
    ])
    subnet_id = subnets['Subnets'][0]['SubnetId']
    log(f'VPC: {vpc_id} | Subnet: {subnet_id}', 'OK')
    return vpc_id, subnet_id


# ── SECURITY GROUP ────────────────────────────────────────────────────────────
def create_security_group(vpc_id):
    log('Creando Security Group...')

    # Verificar si ya existe
    existing = ec2c.describe_security_groups(
        Filters=[
            {'Name': 'group-name', 'Values': [f'{PROJECT}-sg']},
            {'Name': 'vpc-id', 'Values': [vpc_id]},
        ]
    )
    if existing['SecurityGroups']:
        sg_id = existing['SecurityGroups'][0]['GroupId']
        log(f'Security Group ya existe: {sg_id}', 'OK')
        return sg_id

    sg = ec2c.create_security_group(
        GroupName=f'{PROJECT}-sg',
        Description='TicketMaster - HTTP, HTTPS, SSH, Node',
        VpcId=vpc_id,
    )
    sg_id = sg['GroupId']

    ec2c.authorize_security_group_ingress(
        GroupId=sg_id,
        IpPermissions=[
            # SSH
            {'IpProtocol': 'tcp', 'FromPort': 22,   'ToPort': 22,
             'IpRanges': [{'CidrIp': '0.0.0.0/0', 'Description': 'SSH'}]},
            # HTTP
            {'IpProtocol': 'tcp', 'FromPort': 80,   'ToPort': 80,
             'IpRanges': [{'CidrIp': '0.0.0.0/0', 'Description': 'HTTP'}]},
            # Node.js directo
            {'IpProtocol': 'tcp', 'FromPort': 3000, 'ToPort': 3000,
             'IpRanges': [{'CidrIp': '0.0.0.0/0', 'Description': 'Node'}]},
        ],
    )
    log(f'Security Group creado: {sg_id}', 'OK')
    return sg_id


# ── KEY PAIR ──────────────────────────────────────────────────────────────────
def get_or_create_key_pair():
    # AWS Academy ya tiene la key 'vockey' — usarla directamente
    log('Usando key pair de Academy: vockey', 'OK')
    log('Asegurate de tener labsuser.pem descargado del portal de Academy', '!!')
    return 'vockey'

    log('Creando Key Pair...')
    kp = ec2c.create_key_pair(KeyName='vockey')
    with open(key_file, 'w') as f:
        f.write(kp['KeyMaterial'])
    os.chmod(key_file, 0o400)
    log(f'Key guardada en {key_file} — NO PIERDAS ESTE ARCHIVO', 'OK')
    return f'{PROJECT}-key'


# ── EC2 ───────────────────────────────────────────────────────────────────────
def create_ec2(subnet_id, sg_id):
    log('Creando instancia EC2 t2.micro...')

    # User data: instala todo automaticamente al arrancar
    user_data = """#!/bin/bash
exec > /var/log/tm-install.log 2>&1
set -e

echo "=== INICIANDO INSTALACION ==="

# Amazon Linux 2023 usa dnf
dnf update -y
dnf install -y nodejs git

echo "Node version: $(node --version)"
echo "npm version:  $(npm --version)"

# Clonar proyecto
cd /home/ec2-user
git clone """ + GITHUB_REPO + """ app
cd app

# Crear archivo .env
cat > .env << 'ENVEOF'
PORT=3000
NODE_ENV=production
JWT_SECRET=ticketmaster_jwt_aws_secret_2024
JWT_EXPIRES_IN=24h
WHATSAPP_ACCESS_TOKEN=TU_TOKEN_AQUI
WHATSAPP_PHONE_NUMBER_ID=1083640811499065
WHATSAPP_API_VERSION=v18.0
ENVEOF

# Instalar dependencias
npm install

# Cargar datos iniciales
node src/config/seed.js || true

# Instalar PM2
npm install -g pm2

# Arrancar la aplicacion
pm2 start src/app.js --name ticketmaster
pm2 startup systemd -u ec2-user --hp /home/ec2-user
env PATH=$PATH:/usr/bin pm2 startup systemd -u ec2-user --hp /home/ec2-user
pm2 save

# Redirigir puerto 80 -> 3000
iptables -t nat -A PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 3000

echo "=== INSTALACION COMPLETADA ==="
"""

    instances = ec2r.create_instances(
        ImageId=AMI_ID,
        InstanceType=INSTANCE_TYPE,
        KeyName='vockey',
        MinCount=1,
        MaxCount=1,
        SecurityGroupIds=[sg_id],
        SubnetId=subnet_id,
        UserData=user_data,
        TagSpecifications=[{
            'ResourceType': 'instance',
            'Tags': [
                {'Key': 'Name',    'Value': f'{PROJECT}-server'},
                {'Key': 'Project', 'Value': PROJECT},
            ],
        }],
        BlockDeviceMappings=[{
            'DeviceName': '/dev/xvda',
            'Ebs': {
                'VolumeSize': 8,
                'VolumeType': 'gp2',
                'DeleteOnTermination': True,
            },
        }],
    )

    instance = instances[0]
    log(f'Instancia creada: {instance.id}')
    log('Esperando que este en estado running (~30 segundos)...')

    instance.wait_until_running()
    instance.reload()

    ip  = instance.public_ip_address
    dns = instance.public_dns_name
    log(f'EC2 corriendo!', 'OK')
    log(f'IP publica:  {ip}')
    log(f'DNS publico: {dns}')
    return instance.id, ip, dns


# ── DEPLOY ────────────────────────────────────────────────────────────────────
def deploy():
    print('\n' + '='*55)
    print('  TICKETMASTER — DESPLIEGUE EN AWS ACADEMY')
    print('='*55 + '\n')

    state = {}

    vpc_id, subnet_id = get_default_vpc_and_subnet()
    state['vpc_id']    = vpc_id
    state['subnet_id'] = subnet_id

    sg_id = create_security_group(vpc_id)
    state['sg_id'] = sg_id

    key_name = get_or_create_key_pair()
    state['key_name'] = key_name

    instance_id, public_ip, public_dns = create_ec2(subnet_id, sg_id)
    state['instance_id'] = instance_id
    state['public_ip']   = public_ip
    state['public_dns']  = public_dns

    save(state)

    print('\n' + '='*55)
    print('  DESPLIEGUE COMPLETADO')
    print('='*55)
    print(f'\n  Sistema:  http://{public_ip}:3000')
    print(f'  SSH:      ssh -i labsuser.pem ec2-user@{public_ip}')
    print(f'\n  IMPORTANTE: El servidor tarda ~3 minutos en')
    print(f'  terminar la instalacion de Node.js.')
    print(f'  Si no carga de inmediato, espera 3 min y recarga.\n')


# ── DESTROY ───────────────────────────────────────────────────────────────────
def destroy():
    state = load()
    if not state:
        log('No hay infraestructura desplegada.', '!!')
        return

    confirm = input('\nEscribe CONFIRMAR para eliminar la EC2: ')
    if confirm != 'CONFIRMAR':
        log('Cancelado.')
        return

    if 'instance_id' in state:
        log(f'Terminando EC2 {state["instance_id"]}...')
        ec2c.terminate_instances(InstanceIds=[state['instance_id']])
        waiter = ec2c.get_waiter('instance_terminated')
        waiter.wait(InstanceIds=[state['instance_id']])
        log('EC2 eliminada.', 'OK')

    time.sleep(10)

    if 'sg_id' in state:
        try:
            ec2c.delete_security_group(GroupId=state['sg_id'])
            log('Security Group eliminado.', 'OK')
        except Exception as e:
            log(f'SG: {e}', '!!')

    try:
        ec2c.delete_key_pair(KeyName='vockey')
        log('Key pair eliminado.', 'OK')
    except Exception:
        pass

    if os.path.exists(STATE_FILE):
        os.remove(STATE_FILE)

    log('Infraestructura eliminada completamente.', 'OK')


# ── STATUS ────────────────────────────────────────────────────────────────────
def status():
    state = load()
    if not state:
        log('No hay infraestructura desplegada.', '!!')
        return

    print('\n=== ESTADO DE LA INFRAESTRUCTURA ===')
    for k, v in state.items():
        print(f'  {k}: {v}')

    if 'instance_id' in state:
        resp = ec2c.describe_instances(InstanceIds=[state['instance_id']])
        inst = resp['Reservations'][0]['Instances'][0]
        estado = inst['State']['Name']
        ip     = inst.get('PublicIpAddress', 'N/A')
        print(f'\n  Estado EC2: {estado}')
        print(f'  IP actual:  {ip}')
        print(f'  URL:        http://{ip}:3000')


# ── MAIN ──────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    action = sys.argv[1] if len(sys.argv) > 1 else 'deploy'

    if action == 'deploy':
        deploy()
    elif action == 'destroy':
        destroy()
    elif action == 'status':
        status()
    else:
        print(f'Accion desconocida: {action}')
        print('Uso: python3 deploy_academy.py [deploy|destroy|status]')
