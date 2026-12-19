# 0094 — The network and the database are written as code, with no NAT Gateway

**State:** Accepted for the network (built in code 2026-12-20, not deployed). The database part is added to this record by the next pull request.   **Date:** 2026-12-20

**In plain words:** each place (preview, production, and development for the later move) gets its own small private network on AWS, written as code in `infra/`. The database will sit in rooms of that network that have no door to the internet, and only our server may knock, on one port. We leave out the one part that would cost about 33 US dollars a month for each place just to exist (the NAT Gateway).

## What we decided

| Part | Choice | Why |
|---|---|---|
| Network (a VPC) | One per place, address range `10.20.0.0/16`, two zones | Each place is its own AWS account, so the same range is safe. Two zones let the production database keep a second copy in the other zone. |
| Rooms (subnets) | In each zone: one **public** room (for the server, later) and one **isolated** room (for the database) | The isolated room has no route to the internet at all, in or out. |
| NAT Gateway | **None** | It costs about 33 US dollars a month each, plus traffic ([decision 0035](./0035-aws-only.md)). The server lives in a public room and reaches AWS over HTTPS. |
| AWS shortcuts (endpoints) | **S3 gateway endpoint** only | Free, and keeps picture traffic inside AWS. Interface endpoints cost about 7 US dollars a month per zone each, so none are added; we add one only when a real need appears. |
| Doors (security groups) | **Server door:** nothing in yet (the server stack adds API Gateway later); out only to HTTPS and to the database. **Database door:** in only from the server door, on port 5432; no way out. | Least privilege: a stranger on the internet and any other service in the network cannot reach the database. |
| Record of refused traffic | A flow log of **refused** traffic only, kept as long as the server logs (14, 30, 90 days) | Shows probing, costs cents. |
| Zone names | Picked by CloudFormation while deploying | Building and testing then need no AWS login, and no zone name is written in code. |

## Pros (what we gain)

- The same network every time, reviewed in a pull request before anyone clicks deploy.
- The database cannot be reached from the internet even by mistake: its rooms have no route out or in.
- A tested promise: the tests fail if a NAT Gateway, a public database door or a wider rule appears.

## Cons and risks (what it costs)

- **The server runs in a public room.** Its protection is its security group (only API Gateway's connection may come in) plus a secret header checked by the server. A mistake in that group would expose the server, so the server pull request tests it.
- The server reaches AWS services over the internet (HTTPS), not over private shortcuts. Fine for traffic this small; interface endpoints can be added later.
- Other stacks that use the network link to it, so a later change to the network's outputs needs care (CloudFormation locks a value that another stack reads).

## Cost (plain words, US dollars a month, checked on the AWS pricing pages when the stack was written)

- Network, rooms, doors, S3 shortcut, internet gateway: **0**.
- Refused-traffic log: **under 1** at our size.
- Total for the network: **under 1 per place**.

## Other options we turned down

- **NAT Gateway:** about 33 a month per place for nothing the app needs now.
- **Everything in private rooms with interface endpoints:** about 7 a month per endpoint per zone; a dozen AWS services would cost more than the rest of the stack.
- **A load balancer in front:** about 16 a month plus traffic; API Gateway is enough ([decision 0035](./0035-aws-only.md)).

## Reconsider when

The server needs to reach a service outside AWS from a private room, or the traffic grows to where endpoints are cheaper than internet traffic.
