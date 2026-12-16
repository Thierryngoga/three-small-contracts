const { expect } = require("chai");
const { ethers } = require("hardhat");

async function deploy(name) {
  const c = await ethers.deployContract(name);
  await c.waitForDeployment();
  return c;
}
async function receipt(tx, label, contract, event, args) {
  const r = await (await tx).wait();
  expect(r.status).to.equal(1);
  const parsed = r.logs.map(l => { try { return contract.interface.parseLog(l); } catch { return null; } })
    .find(l => l && l.name === event);
  expect(parsed, event).to.exist;
  expect([...parsed.args]).to.deep.equal(args);
  console.log(`    ${label}: block ${r.blockNumber}, gas ${r.gasUsed}, event ${event}`);
  return r;
}
async function fails(call, contract, name, args = []) {
  let error;
  try { await (await call()).wait(); } catch (e) { error = e; }
  expect(error, "expected revert").to.exist;
  const data = error.data?.data || error.data;
  const parsed = contract.interface.parseError(data);
  expect(parsed.name).to.equal(name);
  expect([...parsed.args]).to.deep.equal(args);
  const hash = error.transactionHash;
  expect(hash, "failed transaction hash").to.exist;
  const r = await ethers.provider.getTransactionReceipt(hash);
  expect(r.status).to.equal(0);
  console.log(`    Expected revert: ${name}; block ${r.blockNumber}, status 0`);
}

describe("SavingsGroup", function () {
  let c, owner, alice, bob;
  beforeEach(async () => { [owner, alice, bob] = await ethers.getSigners(); c = await deploy("SavingsGroup"); });
  it("owner adds a member and emits MemberAdded", async () => {
    await receipt(c.addMember(alice.address), "addMember(alice)", c, "MemberAdded", [alice.address]);
    expect(await c.isMember(alice.address)).to.equal(true);
  });
  it("member deposits 0.4 and 0.35 ETH; balanceOf = 0.75 ETH", async () => {
    await c.addMember(alice.address);
    const a = ethers.parseEther("0.4"), b = ethers.parseEther("0.35");
    await receipt(c.connect(alice).deposit({value:a}), "deposit(0.4 ETH)", c, "Deposited", [alice.address,a]);
    await receipt(c.connect(alice).deposit({value:b}), "deposit(0.35 ETH)", c, "Deposited", [alice.address,b]);
    expect(await c.balanceOf(alice.address)).to.equal(a+b);
    expect(await c.balanceOf(bob.address)).to.equal(0n);
    expect(await ethers.provider.getBalance(await c.getAddress())).to.equal(a+b);
    console.log("    balanceOf(alice) = 0.75 ETH; balanceOf(bob) = 0 ETH");
  });
  it("rejects non-owner adding members", async () => {
    await fails(()=>c.connect(bob).addMember(alice.address,{gasLimit:500000}),c,"NotOwner");
    expect(await c.isMember(alice.address)).to.equal(false);
  });
  it("rejects non-member deposit", async () => {
    await fails(()=>c.connect(bob).deposit({value:1n,gasLimit:500000}),c,"NotMember");
    expect(await c.balanceOf(bob.address)).to.equal(0n);
  });
  it("rejects zero-value deposit", async () => {
    await c.addMember(alice.address);
    await fails(()=>c.connect(alice).deposit({gasLimit:500000}),c,"ZeroDeposit");
    expect(await c.balanceOf(alice.address)).to.equal(0n);
  });
});

describe("ProduceLog", function () {
  let c, owner, collector, farmer, outsider;
  beforeEach(async () => { [owner,collector,farmer,outsider]=await ethers.getSigners(); c=await deploy("ProduceLog"); });
  it("owner approves collector; approval flag is true", async () => {
    await receipt(c.approveCollector(collector.address),"approveCollector",c,"CollectorApproved",[collector.address]);
    expect(await c.approvedCollectors(collector.address)).to.equal(true);
  });
  it("approved collector adds delivery; array, timestamp and event match", async () => {
    await c.approveCollector(collector.address);
    const tx=await c.connect(collector).addDelivery(farmer.address,25,"A");
    const r=await tx.wait();
    const block=await ethers.provider.getBlock(r.blockNumber);
    await receipt(tx,"addDelivery(25 kg, A)",c,"DeliveryLogged",[farmer.address,collector.address,25n,"A",BigInt(block.timestamp)]);
    const d=await c.deliveries(0);
    expect([...d]).to.deep.equal([farmer.address,25n,"A",BigInt(block.timestamp)]);
    expect(await c.deliveryCount()).to.equal(1n);
    console.log(`    deliveries(0): 25 kg, grade A, timestamp ${d.timestamp}; count = 1`);
  });
  it("rejects approval by non-owner", async () => {
    await fails(()=>c.connect(outsider).approveCollector(collector.address,{gasLimit:500000}),c,"NotOwner");
    expect(await c.approvedCollectors(collector.address)).to.equal(false);
  });
  it("rejects unauthorized collector", async () => {
    await fails(()=>c.connect(outsider).addDelivery(farmer.address,25,"A",{gasLimit:500000}),c,"NotCollector");
    expect(await c.deliveryCount()).to.equal(0n);
  });
  it("rejects delivery with zero kg", async () => {
    await c.approveCollector(collector.address);
    await fails(()=>c.connect(collector).addDelivery(farmer.address,0,"A",{gasLimit:500000}),c,"InvalidDelivery");
    expect(await c.deliveryCount()).to.equal(0n);
  });
});

describe("TicketSale", function () {
  let c, buyer, other;
  beforeEach(async () => { [buyer,other]=await ethers.getSigners(); c=await deploy("TicketSale"); });
  it("buy accepts exact fixed price and records ticket", async () => {
    const p=await c.PRICE();
    expect(p).to.equal(ethers.parseEther("0.01"));
    expect(await c.MAX_TICKETS()).to.equal(3n);
    await receipt(c.buy({value:p}),"buy(0.01 ETH)",c,"TicketPurchased",[buyer.address,1n,p]);
    expect(await c.sold()).to.equal(1n);
    expect(await c.ticketsOf(buyer.address)).to.equal(1n);
    expect(await ethers.provider.getBalance(await c.getAddress())).to.equal(p);
    console.log("    sold = 1; ticketsOf(buyer) = 1; fixed cap = 3");
  });
  it("rejects wrong amount with custom error", async () => {
    const p=await c.PRICE();
    await fails(()=>c.buy({value:p-1n,gasLimit:500000}),c,"WrongAmount",[p,p-1n]);
    expect(await c.sold()).to.equal(0n);
  });
  it("sells three tickets then rejects the fourth", async () => {
    const p=await c.PRICE();
    for(let i=1;i<=3;i++) await receipt(c.buy({value:p}),`buy #${i}`,c,"TicketPurchased",[buyer.address,BigInt(i),p]);
    await fails(()=>c.connect(other).buy({value:p,gasLimit:500000}),c,"SoldOut");
    expect(await c.sold()).to.equal(3n);
    expect(await c.ticketsOf(other.address)).to.equal(0n);
    console.log("    sold remains 3; rejected buyer has 0 tickets");
  });
});
